# 🚀 FloatDeck (Core Extension)

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)
[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Available-success.svg)](https://chromewebstore.google.com/detail/floatdeck-pro-productivit/fgjkbefnkemgblhfinhmhladjndlldln?hl=pt-BR&utm_source=ext_sidebar)
[![Status](https://img.shields.io/badge/Status-Beta%20Active-orange.svg)]()

> **FloatDeck** is an enterprise-grade Google Chrome extension designed to eliminate tab-switching fatigue by enabling multi-screen monitoring via responsive floating windows.

🔗 **[Visit the Official Landing Page Repository](https://github.com/Clarques/floatdeck-app)**

---

## 🎯 Strategic Vision & Product Discovery

This project is not just a coding exercise; it is the resolution of an operational efficiency bottleneck. 
Professionals handling high volumes of information (developers monitoring logs, CX analysts tracking tickets, logistics operators) lose valuable time shifting their screen focus. 

FloatDeck applies the **"Always on Top" Overlay** concept directly within the browser, transforming any web system into a manageable widget, thereby improving productivity metrics and reducing user cognitive load.

## ✨ Core Features

- **Float Engine:** Instantly detaches any web page into an independent floating window.
- **Scope Isolation:** Architecture that ensures injected CSS and JS do not conflict with the host site's DOM.
- **Memory & Performance:** Optimized to maintain low RAM consumption, even with multiple active floating instances.
- **Privacy-First (Local Storage):** Fully compliant with LGPD/GDPR. No user data, history, or window templates are sent to external servers. Everything runs locally via `chrome.storage.local`.

## 🛠️ Tech Stack & Architecture

- **Frontend:** Vanilla JavaScript (ES6+), HTML5, advanced CSS3 (Glassmorphism UI).
- **Integration:** Google Chrome Extensions API (Manifest V3, Background Service Workers, Content Scripts, Message Passing).
- **Version Control & Quality:** Git, JSDoc Annotations for maintainability.

## ⚙️ How to Run Locally (Developer Mode)

If you want to audit the code or contribute to the project, follow these steps:

1. Clone this repository to your local machine.
2. Open Google Chrome and go to `chrome://extensions/`.
3. Enable **"Developer mode"** in the top right corner.
4. Click on **"Load unpacked"** and select the root folder of this repository.
5. The FloatDeck icon will appear in your toolbar, ready to use!

---

## 👨💻 About the Developer

**Diego Claro Marques** | *Full Stack Developer & Strategic Manager*

Focused on bridging robust software engineering with business vision to build scalable products that solve real-world pain points.

- [LinkedIn](https://www.linkedin.com/in/diego-marques-negocios/)
- [Portfolio](https://webfoguete.com/)

---
📝 *This project is licensed under the GPL-3.0 License. Feel free to fork and contribute.*
