#!/usr/bin/env python3
"""
Generate French voice audio files directly from src/data/frenchPack.ts.

- Uses ElevenLabs `eleven_v4` with per-line acting tags when ELEVENLABS_API_KEY is set.
- Applies an open-air EQ pass via ffmpeg so voices sit naturally in the Paris terrace mix.
- Falls back to free edge-tts if no API key is present.

Usage:
  python3 scripts/generate_audio.py                  # generate all clips
  python3 scripts/generate_audio.py camille          # only Camille clips
  python3 scripts/generate_audio.py theo             # only Théo clips
  python3 scripts/generate_audio.py --missing        # only clips not yet on disk
  python3 scripts/generate_audio.py --suffixes a,b   # only clips matching suffixes
"""

import asyncio
import json
import os
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT / "public"
ENV_FILES = [ROOT / ".env", ROOT / ".env.local"]

DEFAULT_CAMILLE_VOICE = "YxrwjAKoUKULGd0g8K9Y"
DEFAULT_THEO_VOICE = "Ayvd8fDj52DfUWXZeAFe"  # Nathan Doré

# Inline Eleven v4 acting scripts keyed by audio path suffix (e.g. "camille/t1_prompt.mp3")
ACTING_SCRIPTS = {
    # Camille (il + shared)
    "camille/t1_prompt.mp3": "[teasing] Alors, tu m’as vue avant… ou t’as juste suivi la musique ?",
    "camille/t1_smooth.mp3": "[warmly] Ooh, direct. Pas mal. [teasing] Bon, t’as cinq minutes avant que mon verre soit vide.",
    "camille/t1_textbook.mp3": "[sighs] « Mademoiselle » ? [sarcastically] On dirait un manuel de 1998. T’es venu visiter un musée ?",
    "camille/t1_chaotic.mp3": "[laughs] Haha, t’as du cran au moins. [whispers] Mais fais gaffe, je mords.",
    "camille/t2_prompt.mp3": "[teasing] Dis-moi la vérité… t’es arrivé à Paris hier ou tu fais semblant d’être mystérieux ?",
    "camille/t2_prompt_f.mp3": "[teasing] Dis-moi la vérité… t’es arrivée à Paris hier ou tu fais semblant d’être mystérieuse ?",
    "camille/t2_smooth.mp3": "[warmly] Mmm… tu marques un point. J’avoue que ça marche un peu.",
    "camille/t2_textbook.mp3": "[amused] Euh… « très excité » ? Respire un coup, on vient à peine de s’asseoir.",
    "camille/t2_chaotic.mp3": "[sighs] Non mais sérieux… la Tour Eiffel ? Mon téléphone vient de vibrer, excuse-moi.",
    "camille/t3_prompt.mp3": "[playfully] Tu veux goûter mon verre, ou t’as peur que ce soit trop fort pour toi ?",
    "camille/t3_smooth.mp3": "[warmly] J’aime bien quand on hésite pas. [whispers] Tiens… dis-moi ce que t’en penses.",
    "camille/t3_textbook.mp3": "[laughs] « Je suis plein » ? Haha, t’es déjà bourré après un verre ? On dit « j’ai assez bu ».",
    "camille/t3_chaotic.mp3": "[laughs] Culotté ! J’aime l’audace… mais rêve pas trop vite.",
    "camille/t4_prompt.mp3": "[whispers] Bon… il se fait tard, et j’ai pas envie de rentrer tout de suite. [teasing] Tu proposes quoi ?",
    "camille/t4_smooth.mp3": "[excited] Un coin caché ? [warmly] OK… tu m’intrigues vraiment là.",
    "camille/t4_textbook.mp3": "[annoyed] Whoa, calme-toi ! On se connaît depuis dix minutes. C’est mort.",
    "camille/t4_chaotic.mp3": "[laughs] Haha, au moins t’es honnête. Mais j’ai pas traversé Paris pour dormir.",
    "camille/t5_prompt.mp3": "[teasing] Dernière question : si je te donne mon numéro, tu m’écris quoi demain ?",
    "camille/t5_smooth.mp3": "[warmly] Parfait. Tiens, note mon numéro… [teasing] et fais pas le mort demain.",
    "camille/t5_smooth_f.mp3": "[warmly] Parfait. Tiens, note mon numéro… [teasing] et fais pas la morte demain.",
    "camille/t5_textbook.mp3": "[sarcastically] Non mais tu vas m’envoyer un e-mail professionnel ? Trop formel pour moi.",
    "camille/t5_chaotic.mp3": "[sighs] « Bébé » ?! On a bu deux verres. Sans rancune, salut.",
    "camille/end_invited.mp3": "[warmly] Franchement, tu m’as bluffée. On se capte demain soir.",
    "camille/end_borderline.mp3": "[teasing] T’es mignon, mais va falloir bosser ton français avant la prochaine fois.",
    "camille/end_borderline_f.mp3": "[teasing] T’es mignonne, mais va falloir bosser ton français avant la prochaine fois.",
    "camille/end_ghosted.mp3": "[sighs] Bon… je vais te laisser finir ton verre. Bonne continuation à Paris.",
    # Théo (il + shared + elle variants)
    "theo/t1_prompt.mp3": "[teasing] T’as mis du temps à te décider… j’ai failli commander sans toi.",
    "theo/t1_smooth.mp3": "[warmly] Ah, ça commence fort. Assieds-toi, j’ai envie de voir la suite.",
    "theo/t1_textbook.mp3": "[sarcastically] « Monsieur » ? T’as l’air de passer un entretien d’embauche. Détends-toi.",
    "theo/t1_chaotic.mp3": "[amused] Sérieux ? T’as intérêt à être plus intéressant que ton autre rendez-vous.",
    "theo/t1_chaotic_f.mp3": "[amused] Sérieux ? T’as intérêt à être plus intéressante que ton autre rendez-vous.",
    "theo/t2_prompt.mp3": "[teasing] Attends… ton accent est hyper mignon, mais avoue : tu comprends vraiment tout ce que je dis ?",
    "theo/t2_smooth.mp3": "[laughs] Oh là là… tu sors le grand jeu déjà ? Pas mal du tout.",
    "theo/t2_textbook.mp3": "[sarcastically] Sur une appli ? C’est pour ça que tu parles comme un robot ?",
    "theo/t2_chaotic.mp3": "[sighs] Houla… on freine un peu. J’ai même pas fini mon premier verre.",
    "theo/t3_prompt.mp3": "[playfully] Franchement, je crois que tu me fais marcher depuis tout à l’heure.",
    "theo/t3_smooth.mp3": "[warmly] J’en étais sûr. T’es dangereux, toi… j’aime bien.",
    "theo/t3_smooth_f.mp3": "[warmly] J’en étais sûr. T’es dangereuse, toi… j’aime bien.",
    "theo/t3_textbook.mp3": "[laughs] Haha… « faire marcher » veut dire se moquer gentiment. Allez, réveille-toi !",
    "theo/t3_chaotic.mp3": "[laughs] Haha t’as rien compris mais j’admire l’enthousiasme.",
    "theo/t4_prompt.mp3": "[whispers] Le serveur vient de nous jeter un regard… on dirait qu’on fait trop de bruit.",
    "theo/t4_smooth.mp3": "[whispers] Bonne idée. Voilà… comme ça on nous entend plus.",
    "theo/t4_textbook.mp3": "[sarcastically] Ouh là… quel rabat-joie. Tu veux lui demander l’addition aussi ?",
    "theo/t4_chaotic.mp3": "[sighs] Tu t’excuses auprès d’un serveur parisien ? C’est bon, j’ai perdu toute mon énergie.",
    "theo/t5_prompt.mp3": "[teasing] Bon, le bar ferme dans dix minutes. On fait quoi maintenant ?",
    "theo/t5_smooth.mp3": "[warmly] Vendu. Enfile ta veste, je te montre mon endroit préféré.",
    "theo/t5_textbook.mp3": "[sarcastically] Une réunion… super sexy. Bonne nuit alors.",
    "theo/t5_chaotic.mp3": "[sighs] Des livres de grammaire à minuit ? Non merci, je vais prendre un Uber.",
    "theo/end_invited.mp3": "[warmly] T’es plein de surprises. Heureusement que j’ai pas commandé sans toi.",
    "theo/end_invited_f.mp3": "[warmly] T’es pleine de surprises. Heureusement que j’ai pas commandé sans toi.",
    "theo/end_borderline.mp3": "[teasing] T’es drôle, mais révise tes expressions avant qu’on se revoie.",
    "theo/end_ghosted.mp3": "[sighs] Bon… je vais rentrer. Bonne chance avec ton français !",
}


def load_env_key(key: str) -> str:
    if os.environ.get(key):
        return os.environ[key].strip()
    for env_file in ENV_FILES:
        if env_file.exists():
            for line in env_file.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line.startswith(f"{key}=") and not line.startswith("#"):
                    return line.split("=", 1)[1].strip().strip("\"'")
    return ""


def load_audio_jobs(char_filter: str | None = None) -> list[dict]:
    node_script = """
    import('./src/data/frenchPack.ts').then(({ frenchLanguagePack }) => {
      const jobs = [];
      for (const char of frenchLanguagePack.characters) {
        for (const turn of char.turns) {
          jobs.push({ charId: char.id, audio: turn.audio, text: turn.line });
          if (turn.audioF) jobs.push({ charId: char.id, audio: turn.audioF, text: turn.lineF ?? turn.line });
          for (const opt of turn.options) {
            jobs.push({ charId: char.id, audio: opt.reactionAudio, text: opt.reactionLine });
            if (opt.reactionAudioF) jobs.push({ charId: char.id, audio: opt.reactionAudioF, text: opt.reactionLineF ?? opt.reactionLine });
          }
        }
        for (const end of Object.values(char.endings)) {
          jobs.push({ charId: char.id, audio: end.verdictAudio, text: end.verdictLine });
          if (end.verdictAudioF) jobs.push({ charId: char.id, audio: end.verdictAudioF, text: end.verdictLineF ?? end.verdictLine });
        }
      }
      console.log(JSON.stringify(jobs));
    });
    """
    res = subprocess.run(
        ["node", "-e", node_script],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=True,
    )
    jobs = json.loads(res.stdout)
    if char_filter:
        jobs = [j for j in jobs if j["charId"] == char_filter]
    return jobs


def apply_open_air_eq(path: Path) -> None:
    tmp = path.with_suffix(".tmp.mp3")
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(path),
            "-af",
            "highpass=f=95,equalizer=f=210:t=q:w=1.4:g=-4,equalizer=f=3400:t=q:w=1.2:g=1.5",
            "-b:a",
            "128k",
            str(tmp),
            "-loglevel",
            "error",
        ],
        check=True,
    )
    tmp.replace(path)


def generate_with_elevenlabs(
    jobs: list[dict],
    api_key: str,
    only_missing: bool = False,
    suffix_filter: set[str] | None = None,
) -> None:
    camille_id = load_env_key("ELEVENLABS_CAMILLE_VOICE_ID") or DEFAULT_CAMILLE_VOICE
    theo_id = load_env_key("ELEVENLABS_THEO_VOICE_ID") or DEFAULT_THEO_VOICE
    voice_map = {"camille": camille_id, "theo": theo_id}
    model_id = load_env_key("ELEVENLABS_MODEL_ID") or "eleven_v4"

    filtered = []
    for job in jobs:
        rel_path = job["audio"].lstrip("./")
        suffix = rel_path.replace("audio/fr/", "")
        out_path = PUBLIC_DIR / rel_path
        if only_missing and out_path.exists():
            continue
        if suffix_filter is not None and suffix not in suffix_filter:
            continue
        filtered.append((job, rel_path, suffix, out_path))

    print(f"ElevenLabs ({model_id}) -> generating {len(filtered)} files using {voice_map}")

    for idx, (job, rel_path, suffix, out_path) in enumerate(filtered, start=1):
        out_path.parent.mkdir(parents=True, exist_ok=True)
        spoken_text = ACTING_SCRIPTS.get(suffix, job["text"])
        voice_id = voice_map[job["charId"]]

        payload = json.dumps(
            {
                "text": spoken_text,
                "model_id": model_id,
                "language_code": "fr",
            }
        ).encode("utf-8")

        req = urllib.request.Request(
            f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128",
            data=payload,
            headers={
                "xi-api-key": api_key,
                "Content-Type": "application/json",
                "Accept": "audio/mpeg",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                out_path.write_bytes(resp.read())
            apply_open_air_eq(out_path)
            print(f"[{idx}/{len(filtered)}] {rel_path}")
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"ElevenLabs error on {rel_path} ({exc.code}): {body}") from exc


async def generate_with_edge_tts(jobs: list[dict]) -> None:
    voice_map = {"camille": "fr-FR-DeniseNeural", "theo": "fr-FR-HenriNeural"}
    semaphore = asyncio.Semaphore(6)

    async def run_job(job: dict) -> None:
        rel_path = job["audio"].lstrip("./")
        out_path = PUBLIC_DIR / rel_path
        out_path.parent.mkdir(parents=True, exist_ok=True)
        voice = voice_map.get(job["charId"], "fr-FR-DeniseNeural")
        async with semaphore:
            comm = edge_tts.Communicate(job["text"], voice=voice, rate="+5%")
            await comm.save(str(out_path))

    await asyncio.gather(*(run_job(j) for j in jobs))
    print(f"Generated {len(jobs)} Edge TTS audio files in {PUBLIC_DIR / 'audio'}")


if __name__ == "__main__":
    args = sys.argv[1:]
    char_arg = next((a for a in args if a in ("camille", "theo")), None)
    only_missing = "--missing" in args
    suffix_arg = next((a for a in args if a.startswith("--suffixes=")), None)
    suffix_filter = set(suffix_arg.split("=", 1)[1].split(",")) if suffix_arg else None

    all_jobs = load_audio_jobs(char_arg)
    eleven_key = load_env_key("ELEVENLABS_API_KEY")
    if eleven_key:
        generate_with_elevenlabs(all_jobs, eleven_key, only_missing=only_missing, suffix_filter=suffix_filter)
    else:
        asyncio.run(generate_with_edge_tts(all_jobs))
