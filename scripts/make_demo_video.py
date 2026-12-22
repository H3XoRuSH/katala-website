"""Render the captioned Katala walkthrough from the published app screenshots.

Requires Pillow and an FFmpeg executable passed as the first argument.
"""

import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'public' / 'demo'
WIDTH, HEIGHT = 1280, 720
FPS = 24
SCENE_DURATION = 4
DURATION = 3 * SCENE_DURATION
BG = '#0d2529'
WHITE = '#edf4f5'
AQUA = '#85ced1'
MUTED = '#b8d0d3'
FONT_DIR = Path('C:/Windows/Fonts')


def font(size, bold=False):
    return ImageFont.truetype(str(FONT_DIR / ('segoeuib.ttf' if bold else 'segoeui.ttf')), size)


def text(draw, x, y, value, size, fill=WHITE, bold=False):
    draw.text((x, y), value, font=font(size, bold), fill=fill)


def rounded_image(frame, image, box, radius=24):
    x, y, w, h = box
    image = image.resize((w, h), Image.Resampling.LANCZOS)
    mask = Image.new('L', (w, h))
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius, fill=255)
    frame.paste(image, (x, y), mask)


home = Image.open(ROOT / 'assets' / 'app-home.png').convert('RGB')
preview = Image.open(ROOT / 'assets' / 'app-preview.png').convert('RGB')
icon = Image.open(ROOT / 'assets' / 'katala-icon.png').convert('RGBA')
icon.thumbnail((54, 54), Image.Resampling.LANCZOS)


def render(scene, elapsed):
    frame = Image.new('RGB', (WIDTH, HEIGHT), BG)
    draw = ImageDraw.Draw(frame)
    frame.paste(icon, (72, 48), icon)
    text(draw, 140, 49, 'Katala', 34, bold=True)
    text(draw, 73, 643, 'SAY IT', 21, AQUA if scene == 0 else MUTED, True)
    text(draw, 250, 643, 'REVIEW IT', 21, AQUA if scene == 1 else MUTED, True)
    text(draw, 458, 643, 'SAVE IT', 21, AQUA if scene == 2 else MUTED, True)
    draw.line((72, 626, 618, 626), fill='#36585c', width=2)
    draw.line((72 + scene * 182, 626, 72 + (scene + 1) * 182, 626), fill=AQUA, width=4)

    if scene == 0:
        text(draw, 72, 151, 'Say it in', 66, bold=True)
        text(draw, 72, 228, 'Taglish.', 66, AQUA, True)
        text(draw, 73, 330, 'Tap the microphone or type a reminder.', 27, MUTED)
        draw.rounded_rectangle((72, 399, 658, 510), 22, fill='#e0f3f4')
        phrase = 'Pay bills bukas ng 9am'
        shown = max(0, min(len(phrase), int(elapsed * 24)))
        text(draw, 98, 429, phrase[:shown], 37, '#0e1f22', True)
        if shown < len(phrase):
            cursor_x = 100 + draw.textlength(phrase[:shown], font=font(37, True))
            draw.line((cursor_x, 436, cursor_x, 482), fill='#117478', width=3)
        rounded_image(frame, home, (817, 55, 274, 609), 24)
        draw = ImageDraw.Draw(frame)
        # Highlight the actual app's reminder input and microphone.
        draw.rounded_rectangle((824, 600, 1084, 641), 20, outline=AQUA, width=4)
    elif scene == 1:
        text(draw, 72, 151, 'Katala gets', 60, bold=True)
        text(draw, 72, 222, 'what you mean.', 60, AQUA, True)
        for y, label, value in [(342, 'Pay bills', 'Your task'), (424, 'bukas', 'Tomorrow'), (506, 'ng 9am', '9:00 AM')]:
            text(draw, 72, y, label, 33, WHITE, True)
            text(draw, 330, y + 4, value, 30, MUTED)
        crop = preview.crop((0, 1160, 1080, 2400))
        rounded_image(frame, crop, (704, 87, 490, 563), 24)
        draw = ImageDraw.Draw(frame)
        draw.rounded_rectangle((728, 263, 1170, 353), 15, outline=AQUA, width=3)
    else:
        text(draw, 72, 151, 'Review.', 66, bold=True)
        text(draw, 72, 228, 'Then save.', 66, AQUA, True)
        text(draw, 73, 333, 'Check the task, date and time,', 30, MUTED)
        text(draw, 73, 375, 'then tap Save Reminder.', 30, MUTED)
        draw.rounded_rectangle((72, 471, 590, 545), 17, fill=AQUA)
        text(draw, 94, 484, 'Try a reminder in the live demo', 30, '#0d2529', True)
        rounded_image(frame, preview.crop((0, 1160, 1080, 2400)), (704, 87, 490, 563), 24)
        draw = ImageDraw.Draw(frame)
        draw.rounded_rectangle((724, 534, 1175, 608), 36, outline=AQUA, width=4)
    return frame


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    render(0, SCENE_DURATION).save(OUTPUT / 'katala-demo-poster.jpg', quality=93)
    encoder = subprocess.Popen([
        sys.argv[1], '-y', '-hide_banner', '-loglevel', 'error',
        '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{WIDTH}x{HEIGHT}',
        '-r', str(FPS), '-i', '-', '-an', '-c:v', 'libx264', '-crf', '22',
        '-preset', 'fast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
        str(OUTPUT / 'katala-demo.mp4'),
    ], stdin=subprocess.PIPE)
    for number in range(FPS * DURATION):
        t = number / FPS
        scene = int(t / SCENE_DURATION)
        elapsed = t - SCENE_DURATION * scene
        frame = render(scene, elapsed)
        if scene and elapsed < .2:
            frame = Image.blend(render(scene - 1, SCENE_DURATION), frame, elapsed / .2)
        encoder.stdin.write(frame.tobytes())
    encoder.stdin.close()
    if encoder.wait() != 0:
        raise RuntimeError('FFmpeg could not encode the walkthrough')


if __name__ == '__main__':
    main()
