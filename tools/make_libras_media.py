"""Build the 2015 LIBRAS figures and videos used on the LIBRAS page and the home page.

Inputs (one folder, passed as the only argument):
  1.png 2.png 3.png 4.png  screenshots of the 2015 final-presentation slides
  5.webp                   three stacked frames from the 2015 hand-segmentation tests
  feliz.avi saudade.avi domingo.avi
                           2015 live output (MJPEG 1280x720, signer cropped 520x540)
  hands-tracking.mp4       "Hands tracking" from Ruth's YouTube channel (awaUN0j_24E):
                           the same feliz take, after background subtraction, 544x480
  tld-debug.mp4            "ProjectLIBRAS - Adalberto teste 1 recortado": TLD debug view, 680x566
  test.avi                 2015 webcam test (MJPEG 640x480)

Outputs: assets/img/libras/steps/*.{avif,webp}, assets/img/libras/video/*.{avif,webp}
and assets/video/libras/*.mp4. Needs Pillow >= 11 and, for the videos, imageio-ffmpeg.
"""
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
IMG = ROOT / "assets" / "img" / "libras"
VID = ROOT / "assets" / "video" / "libras"

# rough boxes on the slide screenshots; trim() tightens them to the figure
BOXES = {
    "1.png": {"bgsub-raw": (330, 28, 485, 196), "bgsub-mask": (505, 28, 660, 196),
              "arm-box": (132, 260, 400, 460), "arm-sequence": (419, 260, 660, 460)},
    "2.png": {"hands-angle": (48, 107, 322, 290), "hands-labelled": (358, 107, 627, 330)},
    "3.png": {"tld-tracking": (49, 144, 367, 473), "trajectory-output": (400, 144, 712, 473)},
    "4.png": {"trajectory-drawing": (40, 80, 321, 343), "hog-vectors": (356, 80, 637, 343)},
}
CROP = "crop=520:540:380:100"  # the signer inside the 1280x720 live-output frame


def save(img: Image.Image, rel: str, q_webp: int = 86, q_avif: int = 66) -> None:
    path = IMG / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path.with_suffix(".webp"), "WEBP", quality=q_webp, method=6)
    img.save(path.with_suffix(".avif"), "AVIF", quality=q_avif, speed=4)
    print(f"{rel:32s} {img.width}x{img.height}")


def trim(im: Image.Image, box, pad: int = 8) -> Image.Image:
    x0, y0, x1, y1 = box
    r = im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))
    diff = ImageChops.difference(r, Image.new("RGB", r.size, "white")).convert("L").point(lambda v: 255 if v > 40 else 0)
    bb = diff.getbbox()
    return r.crop(bb) if bb else r


def split_rows(im: Image.Image):
    """Split vertically stacked frames on their white separator rows."""
    white = [sum(min(im.getpixel((x, y))) > 235 for x in range(0, im.width, 4)) > im.width / 4 * 0.9 for y in range(im.height)]
    segs, start = [], None
    for y, w in enumerate(white + [True]):
        if not w and start is None:
            start = y
        if w and start is not None:
            if y - start > 50:
                segs.append(im.crop((0, start, im.width, y)))
            start = None
    return segs


def ffmpeg(*args: str) -> None:
    import imageio_ffmpeg
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-y", *args], check=True)


def main(src: Path) -> None:
    for name, boxes in BOXES.items():
        im = Image.open(src / name).convert("RGB")
        for rel, box in boxes.items():
            save(trim(im, box), f"steps/{rel}")
    for i, frame in enumerate(split_rows(Image.open(src / "5.webp").convert("RGB")), 1):
        save(frame, f"steps/test-{i}")

    VID.mkdir(parents=True, exist_ok=True)
    enc = ["-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-movflags", "+faststart", "-an"]
    tmp = src / "_poster.png"
    for word in ("feliz", "saudade", "domingo"):
        ffmpeg("-i", str(src / f"{word}.avi"), "-vf", f"{CROP},format=yuv420p", "-crf", "25", *enc, str(VID / f"{word}.mp4"))
        ffmpeg("-sseof", "-0.2", "-i", str(src / f"{word}.avi"), "-vf", CROP, "-frames:v", "1", str(tmp))
        save(Image.open(tmp).convert("RGB"), f"video/{word}")
    ffmpeg("-i", str(src / "hands-tracking.mp4"), "-vf", "format=yuv420p", "-crf", "25", *enc, str(VID / "feliz-bgsub.mp4"))
    ffmpeg("-sseof", "-0.1", "-i", str(src / "hands-tracking.mp4"), "-frames:v", "1", str(tmp))
    save(Image.open(tmp).convert("RGB"), "video/feliz-bgsub")
    # the first second has a screen-recorder badge and the mouse pointer
    ffmpeg("-ss", "1.0", "-i", str(src / "tld-debug.mp4"), "-vf", "format=yuv420p", "-crf", "27", *enc, str(VID / "tld-debug.mp4"))
    ffmpeg("-ss", "3.4", "-i", str(src / "tld-debug.mp4"), "-frames:v", "1", str(tmp))
    save(Image.open(tmp).convert("RGB"), "video/tld-debug")
    ffmpeg("-i", str(src / "test.avi"), "-vf", "hqdn3d=3:3:4:4,format=yuv420p", "-crf", "29", *enc, str(VID / "test-2015.mp4"))
    ffmpeg("-ss", "2.2", "-i", str(src / "test.avi"), "-frames:v", "1", str(tmp))
    save(Image.open(tmp).convert("RGB"), "video/test-2015")
    tmp.unlink()


if __name__ == "__main__":
    main(Path(sys.argv[1]))
