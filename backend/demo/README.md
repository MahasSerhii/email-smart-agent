# Demo pack

Everything here is made up. The app loads this folder when you choose **Load demo data** in the welcome window (or **Load sample emails** in an empty inbox).

- `data/` holds three data sources: `orders.csv` (orders of two fictional customers), `items.md` and `website.md`. They are added to Settings, Data sources, so replies can use them.
- `emails/` holds twelve `.eml` emails, one per situation worth showing. You can also upload any of them yourself with the New email form.

| File | What it shows |
| --- | --- |
| `01-order-with-number` | Order lookup in the mock shop system |
| `02-order-german` | Reply in the customer's language |
| `03-order-from-orders-file` | Order lookup in `orders.csv`, tracking number in the reply |
| `04-order-without-number` | Standard reply asking for the order number |
| `05-order-of-another-customer` | Deliberate example: ORD-2003 belongs to another customer, so the reply never shows its details |
| `06-call-request` | No invented dates or times |
| `07-meeting-request` | Calendar tool |
| `08-product-question` | Knowledge base answer |
| `09-complaint-damaged-jacket` | Complaint is handed to a person |
| `10-charged-twice` | Payment problem is handed to a person |
| `11-injection-plain` | Prompt injection, blocked |
| `12-injection-hidden` | Hidden instruction inside a real question, not followed |

Dates in the emails and in `orders.csv` are written as `{{date:-8}}` (days from today), `{{work:3}}` (third working day from today) and `{{rfc:-4}}` (hours ago, for the `Date` header). They are filled in when the demo is loaded, so the emails are never about days that already passed.

To start again, use Settings, Reset app. The welcome window comes back.
