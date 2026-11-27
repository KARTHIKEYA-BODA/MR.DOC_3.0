# Mr.Doc — Get Started Landing Page (Standalone Bundle)

This standalone folder contains **all the files and assets needed to run and preview the Mr.Doc Get Started landing page**, completely isolated from the rest of the application codebase.

It features the live, interactive **Paper Crease** WebGL2 shader motion gradient from [gradients.sh](https://gradients.sh/r/c/UHACyY4elR.json) on all sections beneath the hero sky video.

---

## 🚀 How to Run & View

### Option 1: Direct in your browser (Instant)
Double-click `index.html` to open it in any modern browser (Chrome, Edge, Brave, Safari, Firefox).

### Option 2: Using any lightweight local web server
Open a terminal inside this `GETSTARTED_PAGE` directory and run:

```bash
# Using Python (built-in):
python -m http.server 8080

# OR using Node.js / npx:
npx serve .
```
Then visit `http://localhost:8080` in your browser.

---

## 📁 What is Inside This Folder

```
GETSTARTED_PAGE/
├── index.html                   # Complete Get Started landing page markup
├── styles.css                   # Layout, responsive grid, glass navbar, typography
├── README.md                    # Instructions for viewing and sharing
└── assets/
    ├── mrdoc-health-logo.svg    # Mr.Doc brand SVG mark
    ├── h_happy.png              # Mascot icon
    ├── b_b_down.png             # Mascot icon
    └── intro/
        ├── js/
        │   ├── paper-crease.js  # Live WebGL2 Paper Crease motion gradient shader
        │   ├── webfont.js       # Google Fonts loader
        │   ├── jquery-3.5.1...  # Runtime script
        │   └── webflow...js     # Accordion and UI interactions
        ├── css/
        │   └── ovo-credix...css # Intro styling & grid
        ├── images/              # Hero poster, feature cards, dashboard mockup, icons
        └── videos/
            ├── hero_bg.mp4      # Cloudy sky ambient hero video
            └── hero_bg.webm     # WebM format fallback
```

---

## ✨ Features Included

1. **Intact Hero Sky Video**: The top cloudy video header remains vibrant with smooth gradient mask transitions.
2. **Paper Crease WebGL2 Shader**: Live periwinkle/lavender mist folds (`#6e8dff`, `#a9b9ff`, `#d9defa`, `#1a1f4a`) across all remaining sections (4 pillars, 3 steps, features, capabilities, security, FAQ, and footer).
3. **Pointer & Scroll Motion**: Interactive mouse wave ripples and scroll-velocity reactive flow.
4. **Interactive UI**: Accordions, tabs, and "Get Started" preview modal.
5. **Completely Self-Contained**: Zero external backend or workspace dependencies.
