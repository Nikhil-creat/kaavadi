# Kaavadi Employee ID Card

Customisable employee ID card (front and back) for Kaavadi Quick Express Delivery, with a live QR code and Code 39 barcode. Pure HTML, CSS and JavaScript: no build step, works offline.

**Live demo:** https://nikhil-creat.github.io/kaavadi-id-card/

![Front and back preview](preview.png)

## Features
- Editable name, designation, access level, employee ID, phone, email, branch, dates, helpline
- QR code = contact card (vCard) + verification link, configurable in the form
- Barcode = Code 39 of the employee ID
- Photo upload with automatic square crop
- Details remembered in the browser; export as JSON; one-click reset
- Print-ready CR80 size (54 x 85.6 mm) with Save as PDF

## Usage
1. Open `index.html` (or the live demo)
2. Edit the fields and upload a photo
3. Press **Print or save as PDF**: destination "Save as PDF", margins "None", background graphics on

A sample output is in `sample/`.

## Structure
```
index.html   card generator
assets/      logo, default photo, qrcode library
sample/      example PDF
```

## Deploy
GitHub Pages: Settings > Pages > Deploy from branch `main` / root.

## License
MIT
