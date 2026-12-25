# Forms

There is exactly one form on the site: `src/components/forms/ContactForm.astro`, rendered on `/company/contact`.

## How it submits

A plain HTML `POST` to [Web3Forms](https://web3forms.com), which emails each submission to the inbox tied to the access key. There is no validation library and no server of our own. The form works with JavaScript off; a small script improves it when JavaScript is on (see below):

```astro
<form
	name="Contact Form"
	method="POST"
	action="https://api.web3forms.com/submit"
	data-contact-form
>
	<input type="hidden" name="access_key" value={accessKey} />
	<input type="hidden" name="subject" value="New contact form submission" />
	<input type="hidden" name="from_name" value={settings.name} />
	<input type="hidden" name="redirect" value={redirect} />
</form>
```

- **`access_key`** is public by design: it can only send mail to our own inbox, so it is committed in `ContactForm.astro`, not kept in an environment variable. A new key is issued from web3forms.com against the receiving address.
- **`redirect`** sends the visitor to `/company/thanks` after submitting. Without it, a no-JS submit lands on a Web3Forms page. The free plan only allows redirects to our own domain, so it must stay an absolute `https://saffronsharklabs.com/…` URL, built from `settings.url`. That page is kept out of the sitemap in `astro.config.mjs`.
- These hidden inputs are the one place a raw `<input>` is allowed in a form: `FormInput` renders a label and a visible field, which a hidden value has no use for.
- Web3Forms runs its own server-side spam filter on every submission. Its captcha options (hCaptcha, reCAPTCHA, Turnstile) all load a third-party script, which this site doesn't ship, so none is enabled.

## The submit script

Without JavaScript, a failed submission lands on a Web3Forms error page with no way back to the site. So `ContactForm.astro` carries a `<script>` that takes over the submit when JavaScript runs:

- It posts the same `FormData` with `fetch` and `Accept: application/json`, leaving out `redirect`.
- It adds `replyto`, copied from `Email`, so hitting Reply on the notification reaches the visitor. Web3Forms takes the reply-to from a field named `email` by default, and ours is `Email`. Without JavaScript the plain POST sends no `replyto`.
- While sending, the button is disabled and reads "Sending…".
- On success it clears the form, then goes to the **path** of `redirect` (`/company/thanks`), not the absolute URL, so a preview deploy stays on its own host.
- On a `pageshow` from the back/forward cache it re-enables the button. Otherwise pressing Back after a send brings back a page with the button stuck on "Sending…".
- On failure it puts the error, including Web3Forms' reason when there is one, into the `.form-status` paragraph (`role="alert"`, set with `textContent`), and points to the email address as a fallback.

The form stays a working plain HTML `POST`, so the script is an enhancement, not a requirement. Don't make the form depend on it: keep `method`, `action` and `redirect` in the markup. Astro inlines the script, so no `.js` file is emitted; `test/build/output.test.ts` fails if one is.

## The honeypot — do not remove

The `Username` field is a spam trap, added deliberately after the form drew heavy bot submissions. It is a real, visible-to-crawlers input hidden from humans by CSS:

```astro
<FormInput
	type="text"
	label="Username"
	id="Username"
	name="Username"
	autocomplete="username"
	placeholder="JohnDoe69"
/>
```

```css
:global(label[for='Username']) {
	display: none;
}
:global(#Username) {
	display: none;
}
```

It looks like dead code and reads like an accidental leftover. It is neither. Web3Forms does not know about it, so it doesn't drop a submission that fills it in: the email arrives with a `Username` value, and that value is the sign it came from a bot. Web3Forms' own built-in honeypot (`botcheck`) is deprecated in its docs, so we don't add one.

Three things must stay true:

- The field stays in the form and stays hidden.
- It is hidden with CSS in the component, not with `hidden` or `type="hidden"` — the point is that a bot filling every field walks into it.
- The two `:global()` selectors are the deliberate exception to the "no bare global selectors" rule in `conventions/styling-and-theming.md`. They are bare because the field's styles live on `FormInput`, not on `ContactForm`.

`test/components/contact-form.test.ts` asserts all three, so removing or un-hiding the field fails CI. Any new form gets the same treatment.

## Field components

`FormInput`, `FormSelect`, and `FormTextarea` in `src/components/form-fields/` are the only field primitives. Don't write a raw `<input>` in a form.

Each takes `label`, `name`, `id`, `placeholder`, and `required`; `FormInput` also takes `type` (default `text`) and `autocomplete`; `FormSelect` takes `options` as an array of strings. Pass `id` and `name` the same value — `id` is what the `<label for>` binds to and `name` is what reaches the form backend, and the fields are named in PascalCase (`Name`, `Email`, `HowDidYouHearAboutUs`, `Message`) because those names become the labels in the notification email and the Web3Forms dashboard. Renaming one silently changes what the backend records.

Set `autocomplete` on anything a browser can reasonably fill.

`FormSelect` renders a `disabled selected value=""` placeholder option and relies on `:valid` to switch the text from gray to the real input color — which is why the empty option must keep `value=""`.

## Layout

The form is a single-column grid with a `1rem` gap. Fields stack; there are no side-by-side rows. `<Button>` with no `href` renders as the `<button>` submit.
