# Cyclops Cyber Library

A privacy-focused, free online library for Cybersecurity, Ethical Hacking, Linux, Networking, Programming, and IT learning resources.

## Features

- **No Login Required** - Access all resources instantly
- **No Tracking** - Your privacy is respected
- **Free Access** - All resources are open-access or public-domain
- **Dark Cyber Theme** - Modern, hacker-inspired UI
- **Responsive Design** - Works on desktop, tablet, and mobile
- **Fast Loading** - Optimized for performance
- **SEO Friendly** - Semantic HTML with proper meta tags

## Categories

- Ethical Hacking
- Cybersecurity
- Linux
- Networking
- Programming
- Web Security
- Mobile Security
- Cloud Security
- Digital Forensics
- Malware Analysis
- Reverse Engineering
- OSINT
- AI Security

## Pages

| Page | Description |
|------|-------------|
| `index.html` | Homepage with hero, search, featured/latest/popular resources |
| `resources.html` | Full resource library with filters, sort, and pagination |
| `categories.html` | Category overview with statistics |
| `about.html` | Mission, vision, and team information |
| `contact.html` | Contact form and FAQ |

## Project Structure

```
/
├── index.html              # Homepage
├── resources.html          # Resource library
├── categories.html         # Categories page
├── about.html              # About page
├── contact.html            # Contact page
│
├── assets/
│   ├── css/
│   │   ├── style.css       # Main stylesheet (cyber theme)
│   │   └── responsive.css  # Responsive design rules
│   │
│   ├── js/
│   │   ├── app.js          # Core application logic
│   │   ├── resources.js    # Resource library functionality
│   │   └── search.js       # Search and filtering
│   │
│   └── images/             # Image assets
│
├── data/
│   ├── books.json          # Book dataset (legacy)
│   └── resources.json      # Resources dataset (primary)
│
└── README.md
```

## Technical Stack

- **HTML5** - Semantic markup
- **CSS3** - Custom properties, grid, flexbox, animations
- **JavaScript ES6** - Vanilla JS, no frameworks
- **JSON** - Local data storage

## Getting Started

Simply serve the directory with any static file server:

```bash
# Using Python
python -m http.server 8000

# Using Node.js (npx)
npx serve .

# Using PHP
php -S localhost:8000
```

Then open `http://localhost:8000` in your browser.

## Deployment

This is a static website. Deploy to any hosting:

- GitHub Pages
- Netlify
- Vercel
- Cloudflare Pages
- Any web server (Apache, Nginx)

## License

This project is open source and available under the MIT License.
