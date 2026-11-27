"""
Génère les icônes originales de Frigapp aux couleurs du thème :
un réfrigérateur stylisé contenant une feuille (symbole anti-gaspi), blanc sur vert.
Usage (depuis la racine du projet) : python scripts/GenerateIcons.py assets
Prérequis : pip install pillow
"""
import sys
from PIL import Image, ImageChops, ImageDraw

GREEN = (46, 125, 50, 255)       # couleur primaire du thème clair (#2E7D32)
GREEN_DARK = (27, 94, 32, 255)   # bas du dégradé
WHITE = (255, 255, 255, 255)
SS = 4                           # suréchantillonnage (anticrénelage)


def leaf_mask(box):
    """Masque d'une feuille (intersection de deux disques) avec nervure évidée, inclinée."""
    b = int(box)
    a = Image.new('L', (b, b), 0)
    c = Image.new('L', (b, b), 0)
    ImageDraw.Draw(a).ellipse([-b * 0.62, 0, b * 0.82, b], fill=255)
    ImageDraw.Draw(c).ellipse([b * 0.18, 0, b * 1.62, b], fill=255)
    m = ImageChops.multiply(a, c)
    d = ImageDraw.Draw(m)
    d.line([b * 0.5, b * 0.22, b * 0.5, b * 0.80], fill=0, width=max(1, int(b * 0.055)))  # nervure
    return m.rotate(-40, resample=Image.BICUBIC, expand=True)


def draw_glyph(img, scale, color):
    """Dessine le frigo et la feuille, centrés, sur une hauteur de `scale` × taille."""
    size = img.size[0]
    draw = ImageDraw.Draw(img)
    h = size * scale
    w = h * 0.62
    ox, oy = (size - w) / 2, (size - h) / 2
    stroke = h * 0.07
    draw.rounded_rectangle([ox, oy, ox + w, oy + h], radius=h * 0.12, outline=color, width=int(stroke))
    sep_y = oy + h * 0.34
    draw.line([ox + stroke / 2, sep_y, ox + w - stroke / 2, sep_y], fill=color, width=int(stroke * 0.85))
    hw = stroke * 0.85
    hx = ox + w * 0.20
    draw.rounded_rectangle([hx, oy + h * 0.12, hx + hw, oy + h * 0.25], radius=hw / 2, fill=color)
    draw.rounded_rectangle([hx, oy + h * 0.43, hx + hw, oy + h * 0.56], radius=hw / 2, fill=color)
    box = w * 0.58
    cx, cy = ox + w * 0.58, oy + h * 0.70
    mask = leaf_mask(box)
    img.paste(Image.new('RGBA', mask.size, color), (int(cx - mask.size[0] / 2), int(cy - mask.size[1] / 2)), mask)


def gradient_background(big):
    """Fond vert plein avec léger dégradé vertical."""
    img = Image.new('RGBA', (big, big))
    draw = ImageDraw.Draw(img)
    for y in range(big):
        t = y / big
        draw.line([0, y, big, y], fill=tuple(int(GREEN[i] * (1 - t) + GREEN_DARK[i] * t) for i in range(3)) + (255,))
    return img


def render(size, scale, with_background):
    """Rend l'icône (fond vert ou transparent) puis la réduit à la taille finale."""
    big = size * SS
    img = gradient_background(big) if with_background else Image.new('RGBA', (big, big), (0, 0, 0, 0))
    draw_glyph(img, scale, WHITE)
    return img.resize((size, size), Image.LANCZOS)


out = sys.argv[1]
render(1024, 0.62, True).save(f'{out}/icon.png')                 # icône principale
render(1024, 0.50, False).save(f'{out}/adaptive-icon.png')       # premier plan adaptatif (zone sûre)
render(1024, 0.50, False).save(f'{out}/monochrome-icon.png')     # icône à thème Android 13+
render(96, 0.82, False).save(f'{out}/notification-icon.png')     # icône de notification
print('ok')
