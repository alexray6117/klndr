"""Write an amplified diff image so changed regions are obvious."""
from PIL import Image, ImageChops
import sys

before_path, after_path, out_path = sys.argv[1], sys.argv[2], sys.argv[3]
before = Image.open(before_path).convert('RGB')
after = Image.open(after_path).convert('RGB')
diff = ImageChops.difference(before, after)
amplified = diff.point(lambda v: min(255, v * 6))
amplified.save(out_path)
print('wrote', out_path, 'bbox', diff.getbbox())
