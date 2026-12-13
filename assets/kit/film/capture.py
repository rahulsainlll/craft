#!/usr/bin/env python3
"""Render shots to <episode>/out/<shot>.mp4 at 1080x1920, 30 fps: python3 film/capture.py episodes/my-episode door,street
About half a second a frame without a graphics card. film/render.py runs two of these side by side and then adds the sound."""
import sys, asyncio, subprocess, os, time
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); import _env
from playwright.async_api import async_playwright
async def main():
    ep = os.path.abspath(sys.argv[1]); shots = sys.argv[2].split(','); os.makedirs(ep + '/out', exist_ok=True)
    async with async_playwright() as p:
        b, pg, errs = await _env.open_page(p, ep + '/film.html', 540, 960, 2)
        for s in shots:
            t0 = time.time(); tmp = f'{ep}/out/{s}.part.mp4'
            ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=1080:1920,format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', '30', tmp], stdin=subprocess.PIPE)
            dur = await pg.evaluate(f"film.begin('{s}')"); n = round(dur * 30); i = 0
            while i < n:
                ff.stdin.write(await pg.screenshot(type='jpeg', quality=92)); i += 1
                if i < n: await pg.evaluate("film.step()")
            ff.stdin.close(); rc = ff.wait()
            if rc == 0: os.replace(tmp, f'{ep}/out/{s}.mp4')
            print(s, n, 'frames', round(time.time() - t0, 1), 's', 'ok' if rc == 0 else f'ffmpeg failed {rc}', flush=True)
        if errs: print('page errors:', errs[:6])
        await b.close()
asyncio.run(main())
