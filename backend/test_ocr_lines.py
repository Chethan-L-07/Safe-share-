import asyncio
import winocr
from PIL import Image

async def get_ocr():
    img_path = r'storage\uploads\912f3062-4223-43fe-b18f-1609787e86e1_original.png'
    img = Image.open(img_path)
    res = await winocr.recognize_pil(img, 'en')
    for i, line in enumerate(res.lines):
        words_str = ' '.join(w.text for w in line.words)
        if not line.words:
            continue
        min_x = min(w.bounding_rect.x for w in line.words)
        min_y = min(w.bounding_rect.y for w in line.words)
        max_x = max(w.bounding_rect.x + w.bounding_rect.width for w in line.words)
        max_y = max(w.bounding_rect.y + w.bounding_rect.height for w in line.words)
        print(f'Line {i}: "{words_str}" -> x={min_x:.0f}, y={min_y:.0f}, w={max_x - min_x:.0f}, h={max_y - min_y:.0f}')

if __name__ == '__main__':
    asyncio.run(get_ocr())
