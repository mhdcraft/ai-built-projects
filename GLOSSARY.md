# Glossary

**User**:
A person with an account. Has one name and one email; may also have a linked Telegram account. Every email and every Telegram account belongs to exactly one User.

**Role**:
What a User may do: **Admin** or **Staff**. New sign-ups are Staff.

**Account status**:
Where a User stands: **pending** (signed up, waiting for an Admin), **active** (approved, can log in) or **rejected** (sign-up declined, or an active User blocked).

**Admin approval**:
An Admin moving a pending User to active. Only possible once the User's email is verified.

**Blocked**:
An active User an Admin moved to rejected. Their history is kept, and an Admin can re-activate them.

**Declined sign-up**:
A pending User an Admin moved to rejected, as opposed to a Blocked one.

**Re-activation**:
An Admin moving a rejected User back to active. Only possible with a verified email.

**Verified email**:
An email address its User has proved they control by opening a Verification link.

**Verification link**:
The one-time, time-limited link sent to a User's email. A newer link replaces the older one.

**Reset link**:
The one-time, time-limited link sent to a User's Verified email to set a new password. A newer link replaces the older one.

**Linked Telegram**:
The Telegram account attached to a User, usable to log in and to receive notices. Once linked it cannot be changed or removed.

**Telegram request**:
One attempt to log in, sign up or link through Telegram. It belongs to the first Telegram account that opens its link and ends when used, locked or expired.

**One-time code**:
The short-lived code the bot sends for a Telegram request, typed back on the website.

**Product**:
An item in the catalog, identified by a unique title and a SKU, with a unit, a selling price and a quantity in stock. Its quantity only ever changes through recorded stock movements, never by editing the product.

**SKU**:
The product's unique, uppercase code. It stays unique even against archived products.

**Stock status**:
Whether a product is **Out of stock** (quantity 0), **Low stock** (above 0 and at or below the low-stock threshold) or **In stock** (above the threshold). Always worked out from the current quantity and threshold, never kept on the product.

**Stock movement**:
One recorded change to a Product's quantity. Never edited or deleted; a mistake is corrected with a new movement.

**Initial stock**:
The movement for the stock a Product starts with.

**Receive**:
A movement for stock coming in from a Supplier.

**Ship**:
A movement for stock going out, optionally to a named customer.

**Adjustment**:
A signed correction to the count, up or down. It carries no money meaning. Not the same as "Adjust stock", the screen that records a Receive or a Ship.

**Occurred at / Recorded at**:
When the stock actually moved, and when someone entered it. A movement is **backdated** when it occurred well before it was recorded.

**Archived**:
A Product or Supplier an Admin has retired. It is never deleted: its history stays, it is left out of lists, selections and current-stock figures, and it still reserves its title, SKU or name. What happened while it was active still counts.

**Current-stock figure**:
A number about what is in stock right now. It counts only products that are not Archived.

**History figure**:
A number about what happened over a period. It counts Archived products too.

**Range**:
The period history figures are shown for: the last 7, 30 or 90 Tehran calendar days, today so far included. The **previous range** is the same number of full days right before it.

**Income**:
What Ships in a Range sold for, at the selling price each had when recorded.

**Received value**:
What Receives in a Range cost, at each one's unit cost. Admin only.

**Profit**:
Income minus the cost of the goods shipped, at the cost price each Ship was recorded with. Admin only.

**Restore**:
An Admin bringing an Archived Product or Supplier back into use.

**Session**:
A logged-in User's period of access, kept alive without asking for the password again until they log out, are blocked, stay away too long, or the password changes. Changing it from the profile keeps that one Session.
