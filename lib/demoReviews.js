// TEST DATA ONLY. Realistic-looking sample reviews so the product page can be tested.
// Every row made from this file is flagged demo=true so Admin > Reviews can remove it in one click.
const NAMES = ["Aarav K.", "Riya S.", "Karan M.", "Sneha P.", "Imran A.", "Divya R.", "Rohit T.", "Ananya G.", "Vikram N.", "Meera J.", "Arjun B.", "Pooja D.", "Sahil V.", "Neha L.", "Kabir H.", "Tanvi C."];
const BANK = {
  body: [
    ["Does what it says", "Easy to use and it smells nice. My skin feels softer after a week. Will reorder."],
    ["Good texture", "Spreads well and rinses off clean. Not sticky. Using it twice a week now."],
    ["Worth the price", "Was unsure about ordering online but the pack arrived in 4 days and looks premium. Happy with it."],
    ["Gym bag essential", "Keeps in my bag, no leaks. Quick to use after workouts."],
    ["Nice and simple", "No fuss routine. Does the job and I like that the ingredients are on the front."],
    ["Bought a second one", "Liked the first so much I got the pack of 2. My brother is already borrowing it."],
  ],
  hair: [
    ["Hair feels manageable", "Works well with my humid weather. Hair feels softer and easier to comb."],
    ["Light on the hair", "Not greasy at all. A little goes a long way, the bottle will last."],
    ["Good for daily use", "Using it after every wash. Smells good, nothing heavy."],
    ["Happy so far", "Packaging is lovely and the product is easy to apply. Will see how it goes over a month."],
    ["Pleasantly surprised", "Did not expect much from a new brand. Texture is nice and my hair looks neat."],
    ["Recommended", "Told two friends about it already. Delivery was quick too."],
  ],
  face: [
    ["Feels clean", "Easy to use and my face feels fresh after. Not drying for me."],
    ["Nice texture", "Smooth and quick to apply. Fits into my night routine without any fuss."],
    ["Simple and good", "Liked the small size and the clear instructions. Skin feels smooth."],
    ["Good value", "Pack of 3 was a good deal. Using it once a week as directed."],
    ["Smells fine", "Mild smell, no irritation on my skin. Will keep using it."],
    ["Looks great too", "The jar looks good on my shelf and it works as promised."],
  ],
  beard: [
    ["Beard feels softer", "Using it daily. Beard feels softer and easier to style."],
    ["Light and non greasy", "Absorbs quickly and no residue. Smell is mild."],
    ["Good pack", "Delivery was fast and the product is as described. Good for the price."],
    ["Happy with it", "Does the job. Will order the bigger pack next time."],
    ["Nice smell", "Subtle fragrance, easy to use every morning."],
  ],
  feet: [
    ["Feet feel softer", "Using it at night with socks. Heels feel softer after two weeks."],
    ["Easy to apply", "Thick but spreads well. Not sticky once it settles in."],
    ["Good for winter", "Bought it for the dry season and it is working well so far."],
    ["Decent value", "Pack of 2 for me and my mom. She likes it too."],
    ["Will repurchase", "Simple routine, clear instructions, good product."],
  ],
};
// Dates count backwards from today (India time), so a sample review can never be dated in the future.
const istToday = () => { const n = new Date(Date.now() + 19800000); return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()); };
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export function demoFor(slug, category, short = "") {
  const bank = BANK[category] || BANK.body, h = hash(slug), out = [];
  const ratings = [5, 5, 4, 5, 4, 5];
  const n = Math.min(bank.length, 5 + (h % 2));
  for (let i = 0; i < n; i++) {
    const [title, body] = bank[(h + i) % bank.length];
    const days = 4 + ((h >> (i + 1)) % 9) + i * 11;
    const d = new Date(istToday() - days * 86400000);
    out.push({ product_slug: slug, name: NAMES[(h + i * 5) % NAMES.length], rating: ratings[(h + i) % ratings.length], title, body, verified: (h + i) % 4 !== 0, approved: true, featured: false, review_date: d.toISOString().slice(0, 10), demo: true, reply: i === 1 ? "Thank you for the feedback. Glad it is working for you." : "" });
  }
  // de-duplicate titles within a product
  return out.filter((r, i, a) => a.findIndex((x) => x.title === r.title) === i);
}
