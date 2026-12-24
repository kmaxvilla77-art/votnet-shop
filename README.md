# Votnet Shop

A digital shop for planners, guides, eBooks, AI tools and more.
Customers shop at `/`, you manage everything at `/admin` (password protected),
and payment + automatic PDF delivery happen on **Selar**.

- **Hosting:** Vercel → `votnet-shop.vercel.app`
- **Database + product images:** Supabase (free tier)
- **Payments/delivery:** Selar product links (you already have a Selar account)

> **Safety first:** never share your admin password, Supabase `service_role` key, or any
> secret key in chat, screenshots, or GitHub. Keys only go into Vercel's
> Environment Variables screen (and your own password manager).

---

## Step 1 — Create the Supabase project (database)

1. Go to [supabase.com](https://supabase.com) and sign in (GitHub sign-in is easiest).
2. Click **New project**. Name it `votnet-shop`. Choose a strong database password
   and save it in your password manager. Pick the region closest to your customers.
   Keep the **Free** plan — do not add billing.
3. Wait for the project to finish setting up.

## Step 2 — Create the tables + starter products

1. In Supabase, open **SQL Editor** (left sidebar) → **New query**.
2. Open the file `supabase/schema.sql` from this project, copy **all** of it, paste it
   into the SQL editor, and click **Run**.
3. You should see “Success”. This creates the `products`, `sales` and
   `checkout_clicks` tables, the 12 starter products, and the image bucket below.
   It is safe to run again — it will not duplicate the starter products.

## Step 3 — Check the image bucket

1. In Supabase, open **Storage**.
2. Confirm there is a bucket named **`product-images`** and that it is **Public**
   (the SQL in Step 2 creates it; if it is missing, click **New bucket**, name it
   exactly `product-images`, and tick **Public bucket**).

## Step 4 — Get your Supabase keys

In Supabase, open **Project Settings → API** and keep this page open. You will need:

- **Project URL** → this becomes `NEXT_PUBLIC_SUPABASE_URL`
- **`service_role` key** (under Project API keys — click Reveal) → this becomes
  `SUPABASE_SERVICE_ROLE_KEY`. This key is secret: it only ever goes into Vercel,
  never into GitHub or chat.

## Step 5 — Put the code on GitHub

1. Unzip `votnet-shop-vercel.zip` on your computer/phone.
2. On [github.com](https://github.com), click **New repository**, name it
   **`votnet-shop`**, keep it **Private** if you like, and create it
   (do not add a README — this project already has one).
3. Upload all the unzipped files/folders into the repository
   (GitHub web upload works: **Add file → Upload files**, drag everything in,
   then **Commit changes**). Make sure `package.json` is at the top level of the repo,
   not inside another folder.
4. Never upload a `.env.local` file. The `.gitignore` already blocks it.

## Step 6 — Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **Add New… → Project** and **Import** your `votnet-shop` repository.
3. Vercel auto-detects Next.js — leave the build settings as they are.
4. **Before clicking Deploy**, open **Environment Variables** and add each of these
   (name on the left, value on the right):

   | Name | Value |
   | --- | --- |
   | `ADMIN_PASSWORD` | A strong password only you know — this is your `/admin` login |
   | `ADMIN_SESSION_SECRET` | A long random string (mash the keyboard, 40+ characters) |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL from Step 4 |
   | `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key from Step 4 |
   | `NEXT_PUBLIC_SELAR_STORE_URL` | Your Selar store link, e.g. `https://selar.co/yourstore` |

5. Click **Deploy** and wait for it to finish.
6. Your shop is live at **`votnet-shop.vercel.app`**
   (if that name was taken, Vercel shows the exact address it gave you).
   Your admin panel is at **`votnet-shop.vercel.app/admin`** — sign in with the
   `ADMIN_PASSWORD` you just set.

> **Vercel plan note:** Vercel's free Hobby plan is for personal, non-commercial use.
> A shop that takes payments technically belongs on the Pro plan. You can build and
> test on Hobby, but plan to upgrade to Pro (or move the same code to another host)
> once you are selling.

## Step 7 — Connect Selar (payments + automatic delivery)

1. In Selar, open your **Profile settings** and enable **Shopping Cart**.
   This lets buyers add several products on Selar and pay **once**.
2. For each product you want to sell: create it on Selar as a digital product,
   upload the PDF/file and cover image, set the price, publish, and copy its link.
3. In Votnet Shop, go to `/admin` → **Products** → **Edit** that product →
   paste the link into **Selar product link** → **Save changes**.
   The product row should now say Selar link: **Connected**.
4. How checkout works for customers:
   - **1 item in cart** → goes straight to that product's Selar checkout.
   - **Several items** → Votnet Shop lists them and sends the buyer to your Selar
     store to add them to the Selar cart and pay once. (No website can inject items
     into Selar's cart — this is the correct flow.)
   - **Popular combos** → create one bundle product on Selar for true one-click payment.
5. Products without a Selar link show “Selar checkout is being connected” —
   the shop never fakes a payment.

## Step 8 — Test before you share the link

1. Open `votnet-shop.vercel.app` — the 12 starter products should show.
2. Open `/admin`, sign in, add a test product with an image, and confirm it
   appears on the shopfront. Then hide or delete it.
3. Buy one of your own low-price products through Selar to confirm payment and
   automatic delivery work end to end.
4. Record that sale in `/admin` → **Sales**, then check **Analysis** —
   your yearly/monthly revenue, orders and checkout clicks live there.
   (USD and NGN are always shown separately, never mixed.)

## Day-to-day use

- **Add a product:** `/admin` → Products → upload image, title, category
  (Beauty, Style, Wellness, Business, AI Tools, eBooks, Templates, Services,
  or your own custom category), price, currency, Selar link → Add product.
  It appears on the shopfront immediately if “Visible” is ticked.
- **Hide a product:** Products tab → click **Visible** to switch it to **Hidden**.
- **Track money:** record each Selar sale in the Sales tab; the Analysis tab
  shows revenue by year/month/category, top products and checkout clicks.
  Automatic syncing of Selar sales (via Selar's Zapier webhook) is a Phase 2 upgrade.
- **Change your admin password:** Vercel → Project → Settings →
  Environment Variables → edit `ADMIN_PASSWORD` → redeploy
  (Deployments → ⋯ → Redeploy).

## Troubleshooting

- **Admin says “ADMIN_PASSWORD is not set”** → add it in Vercel Environment
  Variables, then redeploy. Env var changes only apply to new deployments.
- **Admin says “Supabase is not connected”** → check
  `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (or the integration-synced aliases `SUPABASE_URL` + `SUPABASE_SECRET_KEY`) in Vercel, then redeploy. The admin panel shows a live Database connected / not connected status with the exact reason.
- **Image upload fails** → confirm the Storage bucket is named exactly
  `product-images` and is Public (Step 3).
- **Shop shows starter products but your edits don't appear** → the Supabase keys
  are missing/wrong, so the shop is using its built-in starter catalog.
  Fix the keys and redeploy.
- **Build fails on Vercel** → make sure `package.json` is at the top level of the
  GitHub repo, then check the build log for the first red error line.

## Run locally (optional, for a developer)

```bash
npm install
cp .env.example .env.local   # fill in your own values, never commit this file
npm run dev                  # http://localhost:3000  (admin at /admin)
```

Without Supabase keys the shopfront still previews with the 12 starter products;
admin saving stays disabled with a clear message until Supabase is connected.
