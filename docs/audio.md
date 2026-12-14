# Letter audio

Every Village Gate letter has one mp3:

`public/audio/letters/<id>.mp3`

The app requests that path and does not care how the file was made. To use a native recording, export an mp3 of the letter name, use the same file name, and replace the file. No code change. Redeploy so Vercel picks up the new file.

## Placeholders in this repo

These files are machine speech, not a person in a quiet room.

- Tool: [gTTS](https://pypi.org/project/gTTS/), language code `pa` (Punjabi)
- Text: the Gurmukhi letter name (`ਊੜਾ`, `ਐੜਾ`, and the rest)
- Why not edge-tts: the voice list used while building this app had Hindi (`hi-IN`) and no Punjabi `pa-IN` neural voice

Regenerate:

```bash
pip install gTTS
npm run audio:placeholders
```

If a `pa-IN` neural voice shows up in edge-tts later, you can point the script at it. Keep the same output file names.

## What to record

Say the letter name clearly, once, at a calm pace:

- ੳ ਊੜਾ
- ਅ ਐੜਾ
- ੲ ਈੜੀ
- ਸ ਸੱਸਾ
- ਹ ਹਾਹਾ
- ਕ ਕੱਕਾ
- ਖ ਖੱਖਾ
- ਗ ਗੱਗਾ
- ਘ ਘੱਘਾ
- ਙ ਙੰਙਾ

A quiet room and a phone voice memo, exported to mp3, is enough. Kids hear this on every teach card and in Sound Pop, so clarity matters more than production polish.
