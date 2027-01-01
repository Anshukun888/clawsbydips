# Clawsbydips: launch guide

```
clawsbydips/
  LAUNCH-GUIDE.md          this guide
  website/                 the site: put this folder online
    index.html             the page and its text
    404.html               shown when someone opens a wrong link
    css/styles.css         colours and layout
    js/config.js           EDIT THIS: phones, hours, prices, services, reviews, Sheet link
    js/nails.js            names and colours of the 8 nail sets
    js/app.js              booking form and buttons (no need to edit)
    js/story3d.js          the 3D scroll film (no need to edit)
    img/                   pictures and maps used by the design
    photos/                ADD HER PHOTOS HERE (names are in photos/README.txt)
    fonts/                 the two fonts
    favicon.svg, share.png, robots.txt
    vercel.json, _headers  settings for Vercel and for Cloudflare
  google-sheet/
    Code.gs                the booking and revenue system: paste it into Apps Script
    Demo with sample bookings.xlsx   how the Sheet looks when it is full (made-up data)
```

The order: step 2 (Sheet), step 3 (online), step 4 (check with Deepa). The site also works without the Sheet. Until you add the Sheet link, bookings go to WhatsApp only.

## 1. Look at it

The 3D film only works from a web address, not from a double-clicked file. Upload the `website` folder first (step 3), then open the link. Before that, use the single-file preview.

Careful when testing: the WhatsApp message is addressed to the real salon number, 9823010524. Close WhatsApp without pressing Send, or put your own number in the three `whatsapp` lines of `js/config.js` while you test.

## 2. Connect the Google Sheet (about 10 minutes)

1. Create a blank Google Sheet named "Clawsbydips bookings". Use your account for the demo and Deepa's account for the real launch.
2. In the Sheet, open **Extensions > Apps Script**.
3. Delete the sample code, paste in everything from `Code.gs`, and save.
4. Optional: near the top, add the email addresses that should hear about each booking.
5. Choose `setup` in the function list and press **Run**. Google asks for permission. Because it is your own script, you may see "Google hasn't verified this app": choose **Advanced**, then continue to the project.
6. Go back to the Sheet and reload it. You should see these tabs: Dashboard, New bookings, Confirmed, Hadigaun, Chakrapath, Pulchowk, Cancelled, Prices. There is also a new **Clawsbydips** menu at the top.
7. To see how it all works, choose **Clawsbydips > Fill with sample bookings**. Remove them with **Clear sample bookings** before the real launch.
8. In **Prices**, type the real price of each service.
9. In Apps Script, choose **Deploy > New deployment > Web app**. Set **Execute as: Me** and **Who has access: Anyone**, then deploy.
10. Copy the web app link ending in `/exec`. Open it in a browser. It should say "Clawsbydips bookings are connected."
11. Paste that link into `js/config.js`: `sheetUrl: "https://script.google.com/macros/s/.../exec"`
12. Make one test booking and check that it appears in New bookings with its price.

### How the staff use it every day

- A website booking lands in **New bookings** with its price.
- Set Status to **Confirmed** and the row moves to **Confirmed** by itself. **Cancelled** moves it to Cancelled. To bring one back, change its status again.
- If a client doesn't come, set **No-show** in Confirmed. That visit stops counting as revenue.
- If a client pays a different amount, change the price in that booking's row.
- For a client who walks in, use **Clawsbydips > Add a walk-in**. Revenue is only complete if walk-ins are added too.
- Each branch has its own tab with its coming visits in time order. It is only for reading.

### How the Dashboard counts

Revenue is the price of every Confirmed visit up to today. No-shows and cancelled visits are left out. Visits later than today are shown as "Booked ahead". A class counts on the day it is confirmed, unless you change its date. Weeks start on Sunday. Pick a branch or a year in the two yellow boxes.

If you edit `Code.gs` later, use **Deploy > Manage deployments > Edit > New version**, so the link stays the same. Running `setup` again keeps all bookings and prices.

Keep the Sheet private. It contains customers' names and phone numbers, and the salon's revenue. Share it only with Deepa and her staff. Anyone who can edit the Sheet can see the revenue.

## 3. Put it online

Use Cloudflare. Vercel also works, but its free plan does not allow business websites, so there you need the paid Pro plan.

**Cloudflare Pages (recommended)**
1. In the Cloudflare dashboard, go to **Workers & Pages**, create a Pages project, and choose to upload files directly.
2. Upload the `website` folder itself, not the outer `clawsbydips` folder.

**Vercel (Pro plan)**
1. Put the whole `clawsbydips` folder in a GitHub repository.
2. In Vercel, import that repository. Leave the settings as they are and deploy. The `vercel.json` at the top of the repository tells Vercel to use the `website` folder.

**After either one**
1. Open the address on a phone and make one full test booking.
2. Add the real domain in the project's domain settings.
3. In `index.html`, change `content="share.png"` to the full address, for example `content="https://yourdomain.com/share.png"`. Link previews on WhatsApp and Facebook need the full address. Upload again.

## 4. Confirm with Deepa before it goes public

- [ ] She is happy with the hand picture and the set pictures. The hand and the satin were made with AI, and the nail sets are 3D renders. They are not photos of her work
- [ ] She approves the site and the text about her
- [ ] The services and classes listed are right
- [ ] Opening hours for each branch, and the booking times offered (now 9 am to 6 pm)
- [ ] Prices, if she wants them shown
- [ ] Whether each branch number is on WhatsApp. If so, put it in that branch's `whatsapp` line
- [ ] She can do the 8 nail sets, and is happy with their names
- [ ] The footer links (TikTok, YouTube, Facebook) are her current pages
- [ ] The map links open at the right places
- [ ] The two customers quoted under "Kind words" are fine with it
- [ ] Clients in the pictures and any photos you add are happy to appear on the website

## Changing things later

- **Any photo you add:** after saving it in `photos`, add its file name to `savedPhotos` in `js/config.js`, for example `savedPhotos: ["logo.png", "work-1.jpg"]`. It doesn't show until it is listed there
- **Price:** `["Gel extension"]` becomes `["Gel extension", "Rs 2,500"]`
- **Hours:** `hours: ""` becomes `hours: "Every day, 9 am to 7 pm"`
- **Her work:** each picture is the cover of a TikTok video, saved as `photos/work-1.jpg` to `photos/work-8.jpg`. To change one, save a new picture under the same name and change its line under `work` in `js/config.js`
- **Reviews:** under `reviews` in `js/config.js`. Use real Google reviews only, with the customer's name. Each line is one card, and the cards move by themselves every 1.5 seconds. The five cards now are parts of two reviews, so swap them as new ones come in
- **Logo:** save the file as `photos/logo.png`. List it in `savedPhotos` and it appears in the header and footer
- **Photo in Meet Deepa:** this is `photos/deepa.jpg`. Save a new photo under the same name to change it
- **Without a saved picture:** if you take a work picture or Deepa's photo out of `savedPhotos`, the site loads it from TikTok instead. That is slower and only works on a public https address
- **Map pins:** `pin` in each branch moves the Google map. The picture behind it (`mapImage`) is a map from OpenStreetMap, so keep its credit line. Hadigaun and Chakrapath point to the landmark across the road, so ask Deepa for the exact spots

After any change, upload the `website` folder again. With GitHub and Vercel, a push updates the site by itself.
