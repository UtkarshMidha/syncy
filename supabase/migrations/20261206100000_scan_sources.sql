-- More ways to capture a contact: platform QR codes, vCard QR, NFC tags and photographed business cards.
alter type contact_source add value if not exists 'qr_blinq';
alter type contact_source add value if not exists 'qr_whatsapp';
alter type contact_source add value if not exists 'qr_instagram';
alter type contact_source add value if not exists 'qr_x';
alter type contact_source add value if not exists 'qr_github';
alter type contact_source add value if not exists 'qr_telegram';
alter type contact_source add value if not exists 'qr_vcard';
alter type contact_source add value if not exists 'nfc';
alter type contact_source add value if not exists 'card_scan';

alter table public.contacts add column if not exists email text, add column if not exists phone text;
