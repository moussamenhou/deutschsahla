# DeutschSahla Premium setup

The public GitHub Pages site stays the frontend. Supabase provides email sign-in,
membership records, and a private Storage bucket for paid lessons, practice data,
and audio.

## 1. Create the project

Create a Supabase project and run `migrations/20270102000000_premium_memberships.sql`
in its SQL editor. In Auth settings, enable email magic links and add the GitHub
Pages URL as an allowed redirect. Supabase's [private bucket and signed URL
rules](https://supabase.com/docs/guides/storage/security/access-control) protect
files after a membership check.

Keep `enabled` set to `false` for now. The browser key is public; never put the
service-role key in website code or the public repository.

## 2. Prepare and upload the private files

From the repository root, run:

```powershell
node build/export_premium_payload.mjs
$env:SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co'
node build/upload_premium_payload.mjs
```

Set `SUPABASE_SERVICE_ROLE_KEY` in your local shell environment before the upload;
do not put it in this file, the public repository, or a message.

The export keeps the first two A1 modules as the free starter. It places the
remaining course modules, practice files, and Premium audio in the private bucket.
It does not change the public repository. Review the generated manifest before
cutover. Copy `_public-cutover/audio.json` over `de/data/audio.json` only after
checking the private bucket upload. The audio files already published in the
public repository cannot be made secret retroactively; moving them only prevents
access through the new site.

After upload, the public build must be cut over so the paid lesson files, paid
practice JSON, premium audio map, and premium MP3 files are removed from the
published branch. Set the project URL and **publishable** key in
`assets/js/premium-config.js` and turn `enabled` on in the same release. Do this
only once the private bucket and sign-in are ready. The current public files stay
available until that cutover.

## 3. Grant membership after payment

Payment is manual until merchant credentials are connected. After you verify a
customer's Mastercard or Cash Plus payment, find their Supabase Auth user and add
an active row in `premium_memberships`, for example:

```sql
insert into public.premium_memberships (user_id, plan, expires_at)
select id, 'monthly', now() + interval '1 month'
from auth.users
where email = 'customer@example.com'
on conflict (user_id) do update
set plan = excluded.plan,
    status = 'active',
    started_at = now(),
    expires_at = excluded.expires_at;
```

For a yearly membership, use `yearly` and `interval '1 year'`. The customer signs
in with the same email address to read the private bucket. Supabase Row Level
Security checks the active membership before it serves paid files.

## 4. Payment setup

The public buttons currently open WhatsApp with a plan and preferred payment
method; they do not accept payment or activate access. Mastercard needs a CMI
merchant checkout link or integration ([CMI e-commerce solution](https://www.cmi.co.ma/fr/solutions-paiement-ecommerce)).
Cash Plus Payment needs merchant onboarding and its transaction API credentials;
its [merchant payment service](https://www.cashplus.ma/services-professionnels/cash-plus-payment)
generates a unique transaction token. Add those only after the provider approves
the merchant account; never ask customers to send card numbers in WhatsApp.
