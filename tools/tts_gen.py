# Speaking savollari uchun tabiiy ovozli mp3 yasaydi (Microsoft Neural, edge-tts).
# list.json: [{"h": "<xesh>", "t": "<matn>"}] — worker /tts/list dan.
import asyncio, json, os, sys
import edge_tts
VOICE = os.environ.get("TTS_VOICE", "en-GB-SoniaNeural")
OUT = "assets/tts"; LIMIT = int(os.environ.get("TTS_LIMIT", "400"))
async def one(sem, h, t):
    path = f"{OUT}/{h}.mp3"
    async with sem:
        for k in range(3):
            try:
                await edge_tts.Communicate(t, VOICE, rate="-6%").save(path + ".tmp")
                if os.path.getsize(path + ".tmp") > 1500:
                    os.replace(path + ".tmp", path); return 1
            except Exception as e:
                print("retry", h, e, file=sys.stderr); await asyncio.sleep(2 + 3 * k)
        try: os.remove(path + ".tmp")
        except OSError: pass
        return 0
async def main():
    items = json.load(open("list.json"))
    todo = [x for x in items if x.get("h") and x.get("t") and not os.path.exists(f"{OUT}/{x['h']}.mp3")][:LIMIT]
    print(f"jami {len(items)}, yangi {len(todo)}")
    sem = asyncio.Semaphore(4)
    ok = sum(await asyncio.gather(*[one(sem, x["h"], x["t"]) for x in todo]))
    print(f"yasaldi {ok}/{len(todo)}")
asyncio.run(main())
