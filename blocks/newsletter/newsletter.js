import { normalizeCell } from '../../scripts/story-utils.js';

const DEFAULTS = {
  label: 'Email address',
  button: 'Sign up',
  confirmation: 'Thanks! Check your inbox to confirm your subscription.',
  required: 'Please enter your email address.',
  invalid: 'That doesn’t look like an email address. Check it and try again.',
};

/** Keys authors can set in extra two-cell rows, by their (lower-case) first-cell text. */
const ROW_KEYS = {
  confirmation: 'confirmation',
  'confirmation message': 'confirmation',
  'required message': 'required',
  'invalid message': 'invalid',
};

let counter = 0;

/**
 * Reads the authored content.
 * Row 1: [heading + sentence | field label, placeholder, button (a link)]
 * Optional rows: [Confirmation | text], [Required message | text], [Invalid message | text]
 * @param {Element} block
 */
function readContent(block) {
  const [firstRow, ...rows] = [...block.children];
  const [textCell, formCell] = firstRow ? [...firstRow.children] : [];
  normalizeCell(formCell);
  const paragraphs = formCell ? [...formCell.querySelectorAll('p')] : [];
  const link = formCell?.querySelector('a');
  const plain = paragraphs.filter((p) => !p.querySelector('a'));

  const content = {
    text: textCell ? [...textCell.childNodes] : [],
    label: plain[0]?.textContent.trim() || DEFAULTS.label,
    placeholder: plain[1]?.textContent.trim() || '',
    button: link?.textContent.trim() || DEFAULTS.button,
    action: link?.getAttribute('href') || '',
    confirmation: null,
    required: DEFAULTS.required,
    invalid: DEFAULTS.invalid,
  };

  rows.forEach((row) => {
    const [keyCell, valueCell] = [...row.children];
    const key = ROW_KEYS[keyCell?.textContent.trim().toLowerCase()];
    if (!key || !valueCell) return;
    if (key === 'confirmation') content.confirmation = [...valueCell.childNodes];
    else content[key] = valueCell.textContent.trim() || content[key];
  });
  return content;
}

/**
 * Newsletter sign-up: a dark full-width band (default) or a card (variant "card").
 * Client-side only: the address is checked (required, valid email) and the form is
 * replaced by the confirmation message. Nothing is sent anywhere.
 * @param {Element} block
 */
export default function decorate(block) {
  const content = readContent(block);
  counter += 1;
  const id = `newsletter-${counter}`;

  const text = document.createElement('div');
  text.className = 'newsletter-text';
  text.append(...content.text);
  normalizeCell(text);

  const form = document.createElement('form');
  form.className = 'newsletter-form';
  form.noValidate = true;
  if (content.action) form.dataset.action = content.action;

  const label = document.createElement('label');
  label.htmlFor = `${id}-email`;
  label.textContent = content.label;

  const row = document.createElement('div');
  row.className = 'newsletter-row';

  const input = document.createElement('input');
  input.type = 'email';
  input.id = `${id}-email`;
  input.name = 'email';
  input.required = true;
  input.autocomplete = 'email';
  input.spellcheck = false;
  // browsers accept "name@host"; also require a dot in the domain
  input.pattern = '[^@\\s]+@[^@\\s]+\\.[^@\\s]+';
  input.placeholder = content.placeholder;
  input.setAttribute('aria-describedby', `${id}-error`);

  const button = document.createElement('button');
  button.type = 'submit';
  button.className = 'button accent';
  button.textContent = content.button;
  row.append(input, button);

  // error messages: a live region, also tied to the field with aria-describedby
  const error = document.createElement('p');
  error.className = 'newsletter-error';
  error.id = `${id}-error`;
  error.setAttribute('aria-live', 'polite');

  form.append(label, row, error);

  // confirmation: a status region that exists from the start, so it is announced
  const status = document.createElement('div');
  status.className = 'newsletter-confirmation';
  status.setAttribute('role', 'status');
  status.tabIndex = -1;

  const showError = (message) => {
    error.textContent = message;
    input.setAttribute('aria-invalid', 'true');
  };

  const clearError = () => {
    error.textContent = '';
    input.removeAttribute('aria-invalid');
  };

  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid') === 'true' && input.validity.valid) clearError();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    input.value = input.value.trim();
    if (input.validity.valueMissing) {
      showError(content.required);
      input.focus();
      return;
    }
    if (!input.validity.valid) {
      showError(content.invalid);
      input.focus();
      return;
    }
    clearError();
    form.remove();
    if (content.confirmation?.length) {
      status.append(...content.confirmation);
      normalizeCell(status);
    } else {
      const p = document.createElement('p');
      p.textContent = DEFAULTS.confirmation;
      status.append(p);
    }
    block.classList.add('is-subscribed');
    status.focus();
  });

  const panel = document.createElement('div');
  panel.className = 'newsletter-panel';
  panel.append(form, status);

  block.replaceChildren(text, panel);
}
