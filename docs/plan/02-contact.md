# 02 Contact

**Outcome:** a visitor can write to the owner or book a call, and both reach the owner.

## Current problem

`src/components/Contact.jsx` still has a placeholder form ID. Every message ends in an error and nothing is sent. This is issue #1.

## What to build

Two routes, side by side on desktop and stacked on a phone:

1. **Book a call.** A plain link to the owner's booking page. Don't embed the calendar: it adds weight and third-party scripts.
2. **Send a message.** Three fields: name, email or phone, and a message.

   Label the message **"What would you like to talk about?"** with the helper text "A system you need, a process to improve, a role, or a tool on this site."

LinkedIn, GitHub, Upwork and the contact card stay as smaller links below.

Use the heading **"Get in touch"**. Both audiences can answer it.

Remove the "similarly weird integration problem" heading and the paragraph under it. Also remove the whole "Currently curious" section (`src/components/CurrentlyCurious.jsx`) and its menu link. It says the owner is still figuring out freelance consulting, which undersells them to a business owner.

## Behaviour

- After sending, show the result where the visitor is looking and announce it to screen readers.
- If sending fails, keep what they typed and show working links to the other routes.
- Check that the contact field looks like an email address or a phone number, and say plainly what is wrong if it doesn't.
- Keep the hidden spam field.
- Field borders and text must be easy to see. The current borders almost vanish on white.
- Say in one short line that the message goes through a form service.

## Missing values

Keep the form ID and the booking link in one configuration place. If a value is missing, leave that route out completely. Never show a form or button that can't work.

If both are missing, LinkedIn becomes the main route. Ship this part in that state and carry on to part 03. The two delivery checks below stay open until the values arrive.

The form ID is visible in any page that uses it, so it isn't a secret. Don't publish the owner's email address or phone number.

## Done when

- [ ] A message sent from the live site has reached the owner, and the owner confirms it.
- [ ] The booking link opens the right page.
- [ ] A forced failure keeps the typed text and offers another route.
- [ ] The form works with a keyboard alone, and errors are announced.
- [ ] The build fails if the text `YOUR_FORM_ID` appears in `dist/`.
- [ ] Issue #1 can be closed.
