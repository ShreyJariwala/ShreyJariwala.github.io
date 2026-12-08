# Make renders look like phone photos: tilt, blur, noise, JPEG. Even-numbered cases only, so both clean and noisy are covered.
import sys, random, glob, os
from PIL import Image, ImageFilter
random.seed(7)
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
for i, f in enumerate(sorted(glob.glob(src + "/*.png"))):
    im = Image.open(f).convert("RGB")
    name = os.path.basename(f)[:-4]
    if i % 2 == 1:
        im = im.rotate(random.uniform(-2.5, 2.5), expand=True, fillcolor=(138, 138, 138), resample=Image.BICUBIC)
        im = im.filter(ImageFilter.GaussianBlur(1.1))
        im = im.resize((int(im.width * 0.55), int(im.height * 0.55)))
    im.save(f"{dst}/{name}.jpg", quality=70 if i % 2 == 1 else 92)
print("degraded")
