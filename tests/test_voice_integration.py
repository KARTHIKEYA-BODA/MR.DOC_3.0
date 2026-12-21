import base64
import json
import threading
import unittest
import urllib.error
import urllib.request
from unittest.mock import patch, MagicMock
import server

class VoiceIntegrationTests(unittest.TestCase):
    def test_browser_can_load_voice_and_sample_scripts_and_secrets_stay_private(self):
        httpd = server.MrDocHTTPServer(('127.0.0.1', 0), server.Handler)
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            origin = 'http://127.0.0.1:' + str(httpd.server_port)
            for file in ('voice-tasks.js', 'voice-actions.js', 'app.js', 'guides-registry.js',
                         'guide-engine.js', 'guide-overlay.js', 'entry/prescription-demo.js'):
                with urllib.request.urlopen(origin + '/' + file + '?test=voice') as response:
                    self.assertEqual(response.status, 200)
                    self.assertIn('javascript', response.headers.get('Content-Type'))
                    self.assertGreater(len(response.read()),100)
            with self.assertRaises(urllib.error.HTTPError) as error:
                urllib.request.urlopen(origin+'/.env')
            self.assertEqual(error.exception.code,404)
            error.exception.close()
        finally:
            httpd.shutdown(); httpd.server_close(); thread.join()

    @patch.object(server.urllib.request, 'urlopen')
    def test_sarvam_receives_browser_audio_and_transcript_is_returned(self, opened):
        response = MagicMock()
        response.__enter__.return_value.read.return_value=json.dumps({'transcript':'Book an appointment tomorrow at 4 pm at Apollo'}).encode()
        opened.return_value=response
        with patch.object(server, 'SARVAM_KEY', 'synthetic-test-key'), patch.object(server, 'GEMINI_KEY', ''):
            result=server.transcribe_voice_audio(base64.b64encode(b'fictional-audio').decode(),'audio/webm','en')
        self.assertIn('Apollo',result)
        request=opened.call_args.args[0]
        self.assertEqual(request.full_url,'https://api.sarvam.ai/speech-to-text')
        self.assertIn(b'filename="recording.webm"',request.data)
        self.assertIn(b'fictional-audio',request.data)
        self.assertIn(b'en-IN',request.data)
        self.assertIn(b'saaras:v4',request.data)

    @patch.object(server.urllib.request, 'urlopen', side_effect=TimeoutError('synthetic'))
    def test_sarvam_errors_do_not_expose_credentials(self, opened):
        with patch.object(server, 'SARVAM_KEY', 'synthetic-secret-key'):
            with self.assertRaises(RuntimeError) as err:
                server.transcribe_voice_audio('YXVkaW8=','audio/webm','en')
        self.assertNotIn('synthetic-secret-key',str(err.exception))

    def test_clean_tts_text_adds_natural_pauses_between_headings_and_bullets(self):
        cleaned = server._clean_tts_text("**What may help**\n- Drink water\n- Rest well")
        self.assertEqual(cleaned, "What may help. Drink water. Rest well")

    def test_tts_voice_profiles_support_spark_clone_and_calm(self):
        with patch.object(server, 'SARVAM_VOICE_ID', 'svc-fake-voice'):
            spark = server._tts_voice_profile('en', 'spark')
            clone = server._tts_voice_profile('en', 'clone')
            calm = server._tts_voice_profile('en', 'calm')
        self.assertEqual(spark['style'], 'spark')
        self.assertFalse(spark['use_cloned'])
        self.assertGreater(spark['pace'], 1.0)
        self.assertGreater(spark['loudness'], 1.1)
        self.assertEqual(clone['style'], 'clone')
        self.assertTrue(clone['use_cloned'])
        self.assertGreater(clone['pace'], 1.0)
        self.assertEqual(calm['style'], 'calm')
        self.assertLess(calm['pace'], 1.0)

        custom = server._tts_voice_profile('en', 'spark', voice_pace=1.25, voice_energy='soft')
        self.assertEqual(custom['pace'], 1.25)
        self.assertEqual(custom['energy'], 'soft')
        self.assertLess(custom['pitch'], 0)
        clamped = server._tts_voice_profile('en', 'spark', voice_pace=5.0, voice_energy='energetic')
        self.assertEqual(clamped['pace'], 1.35)

    def test_tts_stream_endpoint_streams_mp3_and_caches_output(self):
        class FakeWsMsg:
            def __init__(self, msg_type, audio_b64=''):
                self.type = msg_type
                self.data = MagicMock(audio=audio_b64)

        class FakeWs:
            def __init__(self):
                self.configured = None
                self.converted = None
            def __enter__(self):
                return self
            def __exit__(self, *args):
                return False
            def configure(self, **kwargs):
                self.configured = kwargs
            def convert(self, text):
                self.converted = text
            def flush(self):
                pass
            def __iter__(self):
                yield FakeWsMsg('audio', base64.b64encode(b'ID3-chunk-1-').decode())
                yield FakeWsMsg('audio', base64.b64encode(b'chunk-2').decode())
                yield FakeWsMsg('event')

        fake_client = MagicMock()
        fake_client.text_to_speech_streaming.connect.return_value = FakeWs()

        fake_supabase = MagicMock()
        fake_supabase.config.configured = True
        fake_supabase.config.secret_key = 'test-voice-secret'
        fake_supabase.get_user.return_value = {'id': 'voice-u1', 'email': 'voice@example.com', 'username': 'VoiceUser'}

        httpd = server.MrDocHTTPServer(('127.0.0.1', 0), server.Handler)
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            origin = 'http://127.0.0.1:' + str(httpd.server_port)
            with patch.object(server, 'SARVAM_KEY', 'synthetic-key'), \
                 patch.object(server, 'SUPABASE_CLIENT', fake_supabase), \
                 patch.object(server, '_get_sarvam_client', return_value=fake_client), \
                 patch.object(server, '_TTS_STREAM_CACHE', {}), \
                 patch.object(server, '_INFLIGHT_TTS_JOBS', {}):
                unauth_req = urllib.request.Request(
                    origin + '/api/tts/stream',
                    data=json.dumps({'text': 'Hey there!', 'language': 'en'}).encode(),
                    headers={'Content-Type': 'application/json'},
                    method='POST',
                )
                with self.assertRaises(urllib.error.HTTPError) as unauth_err:
                    urllib.request.urlopen(unauth_req, timeout=5)
                self.assertEqual(unauth_err.exception.code, 401)
                unauth_err.exception.close()

                req = urllib.request.Request(
                    origin + '/api/tts/stream',
                    data=json.dumps({'text': 'Hey there! Stay hydrated today.', 'language': 'en', 'voiceStyle': 'spark'}).encode(),
                    headers={
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer voice-token',
                    },
                    method='POST',
                )
                with urllib.request.urlopen(req, timeout=5) as resp:
                    self.assertEqual(resp.status, 200)
                    self.assertEqual(resp.headers.get('Content-Type'), 'audio/mpeg')
                    body = resp.read()
                self.assertEqual(body, b'ID3-chunk-1-chunk-2')
        finally:
            httpd.shutdown()
            httpd.server_close()
            thread.join()

if __name__ == '__main__':
    unittest.main()
