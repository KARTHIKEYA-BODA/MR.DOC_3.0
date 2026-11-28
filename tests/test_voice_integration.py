import base64
import json
import threading
import unittest
import urllib.error
import urllib.request
from unittest.mock import patch, MagicMock
import server

class VoiceIntegrationTests(unittest.TestCase):
    def test_browser_can_load_every_voice_script_and_secrets_stay_private(self):
        httpd = server.MrDocHTTPServer(('127.0.0.1', 0), server.Handler)
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            origin = 'http://127.0.0.1:' + str(httpd.server_port)
            for file in ('voice-tasks.js','voice-actions.js','app.js','guides-registry.js','guide-engine.js','guide-overlay.js'):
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

if __name__ == '__main__':
    unittest.main()
