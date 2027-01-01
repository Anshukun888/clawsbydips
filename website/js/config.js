/* ------------------------------------------------------------------
   CLAWSBYDIPS SETTINGS
   This is the only file you need to edit for day-to-day changes:
   phone numbers, opening hours, prices, services, classes, photos.
   ------------------------------------------------------------------ */
window.CLAWS = {

  // Paste the Google Apps Script web app link between the quotes.
  // It looks like https://script.google.com/macros/s/..../exec
  // While this is empty, bookings go to WhatsApp only.
  sheetUrl: "",

  // Photos you have saved in the photos folder. Add each file name here and it appears.
  // For example: ["logo.png", "deepa.jpg", "work-1.jpg", "work-2.jpg"]
  savedPhotos: ["deepa.jpg", "work-1.jpg", "work-2.jpg", "work-3.jpg", "work-4.jpg", "work-5.jpg", "work-6.jpg", "work-7.jpg", "work-8.jpg"],

  // phone:    the number people call
  // whatsapp: where the booking message goes (977 + number, no + or spaces)
  //
  // Her TikTok captions list 9823010524 as the WhatsApp number, so all three
  // branches use it. If a branch number is also on WhatsApp, change that
  // branch's "whatsapp" line, for example "9779704804842".
  //
  // hours: for example "Sunday to Friday 9 am to 7 pm". Empty = not shown.
  // Logo in the header and footer. Save her logo with this name and add it to savedPhotos above.
  logo: "photos/logo.png",
  mainPhone: "9823010524",
  branches: [
    {
      name: "Hadigaun",
      mapImage: "img/map-hadigaun.webp",
      city: "Kathmandu",
      landmark: "Gahanapokhari, Naxal, opposite Nimboo cafe",
      phone: "9704804842",
      whatsapp: "9779823010524",
      hours: "",
      pin: "27.7164666,85.3347211",   // map pin: Nimboo cafe, opposite the salon
      map: "https://www.google.com/maps/search/?api=1&query=Nimboo%20Cafe%20Gahanapokhari%20Hadigaun%20Kathmandu"
    },
    {
      name: "Chakrapath",
      mapImage: "img/map-chakrapath.webp",
      city: "Kathmandu",
      landmark: "Narayangopal Chowk, opposite Metro Hospital",
      phone: "9704804840",
      whatsapp: "9779823010524",
      hours: "",
      pin: "27.7394951,85.3372517",   // map pin: Metro Hospital, opposite the salon
      map: "https://www.google.com/maps/search/?api=1&query=Metro%20Hospital%20Narayangopal%20Chowk%20Kathmandu"
    },
    {
      name: "Pulchowk",
      mapImage: "img/map-pulchowk.webp",
      city: "Lalitpur",
      landmark: "Near Labim Mall",
      phone: "9704804841",
      whatsapp: "9779823010524",
      hours: "",
      pin: "27.6782363,85.3168528",   // map pin: the salon
      map: "https://www.google.com/maps/search/?api=1&query=ClawsbyDips%20Beauty%20Lounge%20%26%20Academy&query_place_id=ChIJQ4dkwRAZ6zkRn0eVWsw9u5Y"
    }
  ],

  // Times offered in the booking form.
  times: ["9:00 am", "10:00 am", "11:00 am", "12:00 pm", "1:00 pm", "2:00 pm",
          "3:00 pm", "4:00 pm", "5:00 pm", "6:00 pm"],

  // To show a price, write it as ["Gel extension", "Rs 2,500"].
  // A service with no price simply shows its name.
  services: [
    { group: "Nails", items: [["Gel extension"], ["Builder gel"], ["Acrylic"], ["French"], ["Chrome"], ["Nail art"], ["Extension removal"]] },
    { group: "Hands and feet", items: [["Manicure"], ["Pedicure"]] },
    { group: "Lashes", items: [["Lash extensions"], ["Lash lift"]] },
    { group: "Hair", items: [["Global hair colour"], ["Highlights"], ["Hair botox"]] },
    { group: "Makeup", items: [["Bridal makeup"], ["Newari makeup"], ["Party makeup"]] },
    { group: "Skin", items: [["Facial"], ["Waxing"], ["Threading"]] },
    { group: "Bridal package", note: "Nails, manicure, pedicure, makeup, hair, lashes, waxing and facial, all in one place.", items: [["Bridal package"]] }
  ],

  // [name, short description, price (optional)]
  classes: [
    ["Nail extension course", "Gel and builder gel extensions, with theory and practice."],
    ["10-day beginner nail course", "A short start for people new to nails."],
    ["Master course for working abroad", "For people planning to work as a nail artist overseas."],
    ["Lash course", "Extensions and lash lift."],
    ["Manicure and pedicure course", "Hand and foot care, step by step."],
    ["Hair course", "Including hair botox."],
    ["Self makeup class", "Everyday and party makeup you can do yourself."]
  ],

  // "Her work". Each picture is the cover of one of her TikTok videos and links to it.
  // id: the long number at the end of the video link.
  // tone: the colour shown until the picture loads.
  // Your own photos: save them as photos/work-1.jpg, photos/work-2.jpg and so on, in this order,
  // and add the names to savedPhotos above.
  work: [
    { id: "7550228155500383506", tone: "#8c1230", title: "Deep red set", service: "Gel extension" },
    { id: "7725094395535576321", tone: "#7f8f3a", title: "Army green", service: "Gel extension" },
    { id: "7214307322968018178", tone: "#d98aa6", title: "Glitter French line", service: "French" },
    { id: "7724622069786250517", tone: "#b9b3b6", title: "Pearl chrome", service: "Chrome" },
    { id: "7574807561291975956", tone: "#b3202f", title: "Bridal red and gold", service: "Gel extension" },
    { id: "7609134005551697173", tone: "#4f9aa0", title: "Pedicure, step by step", service: "Pedicure" },
    { id: "7724647611512229141", tone: "#6b4a57", title: "Lash lift", service: "Lash lift" },
    { id: "7725108533364100372", tone: "#6e1a22", title: "Dark red hair colour", service: "Global hair colour" }
  ],

  // Real Google reviews only, in the customer's own words, with their name.
  // Each line is one card. The cards move by themselves every 1.5 seconds. Use 4 or more.
  // To add one: { name: "Full name", stars: 5, about: "Two or three words", text: "What they wrote" },
  // These five cards are parts of two reviews. Swap them for new customers as more reviews come in.
  reviews: [
    { name: "Monika Sapkota", stars: 5, about: "Nail skills", text: "her nail skills were absolutely mind blowing so detailed and professional" },
    { name: "Anisha Gautam", stars: 5, about: "The team", text: "everyone was friendly, professional, and made me feel very comfortable" },
    { name: "Monika Sapkota", stars: 5, about: "The result", text: "happy with how my nails turned out and will definitely be coming back" },
    { name: "Anisha Gautam", stars: 5, about: "Worth it", text: "Highly recommend for both quality and service!" },
    { name: "Monika Sapkota", stars: 5, about: "The visit", text: "I felt really nice and comfortable throughout my visit" }
  ],
  googlePlace: "ChIJQ4dkwRAZ6zkRn0eVWsw9u5Y",

  // Photo in Meet Deepa. Save a photo as photos/deepa.jpg and add it to savedPhotos above.
  // If it isn't listed there, the live site shows this photo post from her own TikTok.
  deepaPhoto: "photos/deepa.jpg",
  deepaPost: "7722388405169949953"
};
