"""Audition 10 gentle, doctor-friendly Sarvam AI voices (saves to sarvam_samples/)."""

import os
import wave
from pathlib import Path
from sarvamai import SarvamAI
from sarvamai.play import save

SAMPLE_SPEAKERS = [
    ("01_dev_en_recovery.wav", "dev_en_recovery"),
    ("02_rohan_en_recovery.wav", "rohan_en_recovery"),
    ("03_shubh_en_recovery.wav", "shubh_en_recovery"),
    ("04_shubh_en_narration_gentle.wav", "shubh_en_narration_gentle"),
    ("05_deven_en_conversation.wav", "deven_en_conversation"),
    ("06_ishita_en_medical.wav", "ishita_en_medical"),
    ("07_ritu_en_medical.wav", "ritu_en_medical"),
    ("08_sanchita_en_recovery.wav", "sanchita_en_recovery"),
    ("09_simran_en_therapist.wav", "simran_en_therapist"),
    ("10_aparna_en_companion.wav", "aparna_en_companion"),
]


def load_env_file() -> None:
    env_path = Path(__file__).resolve().with_name(".env")
    if not env_path.is_file():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


def wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as w:
        return w.getnframes() / float(w.getframerate() or 22050)


def main() -> None:
    load_env_file()
    api_key = os.environ.get("SARVAM_API_KEY", "").strip()
    if not api_key:
        raise SystemExit("SARVAM_API_KEY is not set in environment or .env.")

    sample_text = "Hello, I am Mr.Doc. Tell me how you feel today."
    out_dir = Path(__file__).resolve().with_name("sarvam_samples")
    out_dir.mkdir(exist_ok=True)

    client = SarvamAI(api_subscription_key=api_key)
    total_chars = 0
    for filename, speaker in SAMPLE_SPEAKERS:
        out_path = out_dir / filename
        response = client.text_to_speech.convert(
            text=sample_text,
            language_code="en-IN",
            model="bulbul:v4-flash",
            speaker=speaker,
            pace=0.96,
            temperature=0.55,
        )
        save(response, str(out_path))
        total_chars += len(sample_text)
        print(f"{filename} | speaker={speaker} | {wav_duration(out_path):.2f}s | {out_path.stat().st_size} bytes")

    print(f"Done: {len(SAMPLE_SPEAKERS)} files in {out_dir} ({total_chars} total chars)")


if __name__ == "__main__":
    main()
