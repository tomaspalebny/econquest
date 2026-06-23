#!/usr/bin/env python3
"""
Image optimization script for econquest.
Compresses JPEGs, generates responsive variants, and creates WebP versions.
"""

import os
from PIL import Image
from pathlib import Path

# Configuration
IMAGES_DIR = Path(__file__).parent.parent / "images"
QUALITY_JPEG = 82
QUALITY_WEBP = 80
MAX_SIZE_HERO = 500 * 1024  # 500 KB for hero/board
MAX_SIZE_NORMAL = 200 * 1024  # 200 KB for others

# Responsive breakpoints for board-illustrated.jpg
BOARD_BREAKPOINTS = [
    (375, "board-illustrated-375.jpg"),
    (768, "board-illustrated-768.jpg"),
    (1024, "board-illustrated-1024.jpg"),
]

def get_image_files():
    """Get all JPEG files in images directory."""
    return list(IMAGES_DIR.glob("*.jpg"))

def compress_image(img_path: Path, quality: int = QUALITY_JPEG) -> tuple[int, int]:
    """
    Compress a JPEG image in place.
    Returns (original_size, new_size) in bytes.
    """
    original_size = img_path.stat().st_size
    
    with Image.open(img_path) as img:
        # Convert to RGB if necessary (handles RGBA, P mode, etc.)
        if img.mode in ('RGBA', 'P', 'LA'):
            img = img.convert('RGB')
        
        # Save with optimization
        img.save(img_path, format='JPEG', quality=quality, optimize=True, progressive=True)
    
    new_size = img_path.stat().st_size
    return original_size, new_size

def resize_image(img_path: Path, width: int, output_path: Path, quality: int = QUALITY_JPEG):
    """Resize an image to a specific width, maintaining aspect ratio."""
    with Image.open(img_path) as img:
        if img.mode in ('RGBA', 'P', 'LA'):
            img = img.convert('RGB')
        
        # Calculate new height maintaining aspect ratio
        ratio = width / img.width
        new_height = int(img.height * ratio)
        
        resized = img.resize((width, new_height), Image.Resampling.LANCZOS)
        resized.save(output_path, format='JPEG', quality=quality, optimize=True, progressive=True)
    
    return output_path

def convert_to_webp(img_path: Path, quality: int = QUALITY_WEBP) -> Path:
    """Convert a JPEG to WebP format."""
    webp_path = img_path.with_suffix('.webp')
    
    with Image.open(img_path) as img:
        if img.mode in ('RGBA', 'P', 'LA'):
            img = img.convert('RGB')
        
        img.save(webp_path, format='WEBP', quality=quality, method=6)
    
    return webp_path

def format_size(size_bytes: int) -> str:
    """Format bytes as human-readable size."""
    size = float(size_bytes)
    for unit in ['B', 'KB', 'MB']:
        if size < 1024:
            return f"{size:.1f} {unit}"
        size /= 1024
    return f"{size:.1f} GB"

def main():
    print("=" * 60)
    print("Image Optimization Script")
    print("=" * 60)
    
    images = get_image_files()
    print(f"\nFound {len(images)} JPEG images in {IMAGES_DIR}\n")
    
    total_original = 0
    total_compressed = 0
    webp_created = []
    variants_created = []
    
    # Special handling for board-illustrated.jpg
    board_path = IMAGES_DIR / "board-illustrated.jpg"
    if board_path.exists():
        print(f"Processing {board_path.name} (special: responsive variants)...")
        orig_size, comp_size = compress_image(board_path, quality=85)
        total_original += orig_size
        total_compressed += comp_size
        print(f"  Compressed: {format_size(orig_size)} → {format_size(comp_size)} ({100*comp_size/orig_size:.1f}%)")
        
        # Generate responsive variants
        for width, filename in BOARD_BREAKPOINTS:
            variant_path = IMAGES_DIR / filename
            resize_image(board_path, width, variant_path, quality=82)
            var_size = variant_path.stat().st_size
            variants_created.append((filename, var_size))
            print(f"  Created variant: {filename} ({format_size(var_size)})")
        
        # Convert to WebP
        webp_path = convert_to_webp(board_path, quality=80)
        webp_size = webp_path.stat().st_size
        webp_created.append((webp_path.name, webp_size))
        print(f"  Created WebP: {webp_path.name} ({format_size(webp_size)})")
        print()
    
    # Process all other images
    for img_path in images:
        if img_path == board_path:
            continue
        
        print(f"Processing {img_path.name}...")
        orig_size, comp_size = compress_image(img_path, quality=QUALITY_JPEG)
        total_original += orig_size
        total_compressed += comp_size
        reduction = 100 * (orig_size - comp_size) / orig_size if orig_size > 0 else 0
        print(f"  Compressed: {format_size(orig_size)} → {format_size(comp_size)} ({reduction:.1f}% reduction)")
        
        # Convert to WebP
        webp_path = convert_to_webp(img_path, quality=QUALITY_WEBP)
        webp_size = webp_path.stat().st_size
        webp_created.append((webp_path.name, webp_size))
        print(f"  Created WebP: {webp_path.name} ({format_size(webp_size)})")
        print()
    
    # Summary
    print("=" * 60)
    print("SUMMARY")
    print("=" * 60)
    print(f"Total JPEG size before: {format_size(total_original)}")
    print(f"Total JPEG size after:  {format_size(total_compressed)}")
    print(f"Overall reduction:      {100*(total_original-total_compressed)/total_original:.1f}%")
    print(f"\nWebP versions created: {len(webp_created)}")
    print(f"Responsive variants created: {len(variants_created)}")
    
    # List all files with sizes
    print("\n" + "=" * 60)
    print("FINAL IMAGE SIZES")
    print("=" * 60)
    all_files = sorted(IMAGES_DIR.glob("*.jpg")) + sorted(IMAGES_DIR.glob("*.webp"))
    total_final = 0
    for f in all_files:
        size = f.stat().st_size
        total_final += size
        print(f"{f.name:40} {format_size(size)}")
    print(f"\nTotal directory size: {format_size(total_final)}")

if __name__ == "__main__":
    main()
