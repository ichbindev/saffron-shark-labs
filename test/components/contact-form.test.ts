import { beforeAll, describe, expect, it } from 'vitest';
import ContactForm from '../../src/components/forms/ContactForm.astro';
import { render } from '../helpers/render';

const REAL_FIELDS = ['Name', 'Email', 'HowDidYouHearAboutUs', 'Message'];

let document: Document;

beforeAll(async () => {
	({ document } = (await render(ContactForm)) as { document: Document });
});

describe('ContactForm', () => {
	it('posts to Web3Forms', () => {
		const form = document.querySelector('form');
		expect(form?.getAttribute('method')).toBe('POST');
		expect(form?.getAttribute('action')).toBe(
			'https://api.web3forms.com/submit',
		);
	});

	// Web3Forms keys are UUIDs. This fails while the placeholder is still in place.
	it('sends a real Web3Forms access key', () => {
		const key = document
			.querySelector('input[type="hidden"][name="access_key"]')
			?.getAttribute('value');
		expect(key).toMatch(
			/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
		);
	});

	// Without a redirect a no-JS submit lands on web3forms.com. Free plans only
	// allow redirects back to our own domain.
	it('redirects back to the site after submitting', () => {
		expect(
			document.querySelector('input[name="redirect"]')?.getAttribute('value'),
		).toBe('https://saffronsharklabs.com/company/thanks');
	});

	it('sends the field names the form backend records', () => {
		for (const field of REAL_FIELDS) {
			expect(document.querySelector(`[name="${field}"]`)).not.toBeNull();
		}
	});

	it('requires the fields a reply needs', () => {
		for (const field of ['Name', 'Email', 'Message']) {
			expect(
				document.querySelector(`[name="${field}"]`)?.hasAttribute('required'),
				field,
			).toBe(true);
		}
	});

	it('does not require the honeypot, which humans never see', () => {
		expect(
			document.querySelector('[name="Username"]')?.hasAttribute('required'),
		).toBe(false);
	});

	it('labels every real field', () => {
		for (const field of REAL_FIELDS) {
			expect(document.querySelector(`label[for="${field}"]`)).not.toBeNull();
		}
	});

	/*
	 * The Username field is a spam honeypot, not a real field. It has to stay in
	 * the markup and stay hidden by CSS — hiding it with `type="hidden"` or the
	 * `hidden` attribute would let a bot skip it, which is the whole point.
	 */
	it('keeps the honeypot field in the markup', () => {
		expect(document.querySelector('[name="Username"]')).not.toBeNull();
	});

	it('hides the honeypot with CSS rather than a hidden input', () => {
		const honeypot = document.querySelector('[name="Username"]');
		expect(honeypot?.getAttribute('type')).toBe('text');
		expect(honeypot?.hasAttribute('hidden')).toBe(false);
	});

	// The submit script reports failures here. It starts hidden and is announced
	// to screen readers when it appears.
	it('has a hidden status line for submit errors', () => {
		const status = document.querySelector('[data-contact-form] .form-status');
		expect(status?.getAttribute('role')).toBe('alert');
		expect(status?.hasAttribute('hidden')).toBe(true);
	});

	it('has a submit button', () => {
		expect(document.querySelector('button')).not.toBeNull();
	});
});
