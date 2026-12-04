import sys
from io import BytesIO
from PIL import Image, ImageOps
from rembg import new_session, remove


def main() -> int:
    if len(sys.argv) != 3:
        sys.stderr.write("Usage: remove_bg.py <input_path> <output_path>\n")
        return 2

    input_path = sys.argv[1]
    output_path = sys.argv[2]

    with Image.open(input_path) as src:
        img = ImageOps.exif_transpose(src).convert("RGB")
        # Keep portrait resolution sharp while bounding memory/latency for phone photos
        max_dim = 1800
        if max(img.size) > max_dim:
            img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
        buf = BytesIO()
        img.save(buf, format="PNG")
        prepared_bytes = buf.getvalue()

    session = new_session("u2net")
    result_bytes = remove(prepared_bytes, session=session)

    out_img = Image.open(BytesIO(result_bytes)).convert("RGBA")
    out_img.save(output_path, "PNG")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
