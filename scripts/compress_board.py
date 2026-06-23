#!/usr/bin/env python3
"""Compress board-illustrated.jpg by resizing and compressing."""

from PIL import Image
from pathlib import Path

images_dir = Path("images")
board_path = images_dir / "board-illustrated.jpg"

# Open and resize to max 1100px width (from 1536px)
with Image.open(board_path) as img:
    if img.mode in ('RGBA', 'P', 'LA'):
        img = img.convert('RGB')
    
    # Resize to 1100px width
    if img.width > 1100:
        ratio = 1100 / img.width
        new_height = int(img.height * ratio)
        img = img.resize((1100, new_height), Image.Resampling.LANCZOS)
        print(f"Resized to 1100x{new_height}")
    
    # Save with quality 75
    img.save(board_path, format='JPEG', quality=75, optimize=True, progressive=True)

size = board_path.stat().st_size
print(f"board-illustrated.jpg: {size / 1024:.1f} KB")

# Regenerate WebP
with Image.open(board_path) as img:
    if img.mode in ('RGBA', 'P', 'LA'):
        img = img.convert('RGB')
    webp_path = images_dir / "board-illustrated.webp"
    img.save(webp_path, format='WEBP', quality=80, method=6)
    print(f"board-illustrated.webp: {webp_path.stat().st_size / 1024:.1f} KB")

# Regenerate variants
for width, filename in [(375, "board-illustrated-375.jpg"), 
                         (768, "board-illustrated-768.jpg"), 
                         (1024, "board-illustrated-1024.jpg")]:
    with Image.open(board_path) as img:
        if img.mode in ('RGBA', 'P', 'LA'):
            img = img.convert('RGB')
        ratio = width / img.width
        new_height = int(img.height * ratio)
        resized = img.resize((width, new_height), Image.Resampling.LANCZOS)
        variant_path = images_dir / filename
        resized.save(variant_path, format='JPEG', quality=82, optimize=True, progressive=True)
        print(f"{filename}: {variant_path.stat().st_size / 1024:.1f} KB")
