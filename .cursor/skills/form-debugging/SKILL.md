---
name: form-debugging
description: Use this skill when debugging form behavior in frontend applications, especially for submission issues, missing values, event handling bugs, async state problems, and validation-related failures.
---

# Form Debugging

Use this skill when investigating frontend form issues such as:
- submit button does nothing
- values are undefined or missing
- validation behaves incorrectly
- async submit logic gets stuck
- loading state never resets
- fields do not update as expected

Follow this process:

1. Identify the exact failure
- What is the observed behavior?
- What is the expected behavior?
- Is the issue reproducible every time?

2. Check null and undefined risks
- Are form values initialized correctly?
- Are nested properties being accessed safely?
- Are default values missing?
- Are optional fields handled correctly?

3. Check event handling
- Is the submit handler wired correctly?
- Is preventDefault used when needed?
- Are onChange/onInput handlers updating state correctly?
- Is the correct field name or key being used?

4. Check async submit flow
- Does the submit handler await async calls correctly?
- Are loading, success, and error states updated in all branches?
- Can a thrown error skip cleanup logic?
- Is the button disabled forever because state is not reset?

5. Check state and data flow
- Is the component using controlled inputs consistently?
- Is state updated from the correct source?
- Is stale state being read after async work?
- Are props and local state conflicting?

6. Suggest the smallest safe fix
- Prefer local fixes before refactoring
- Do not rewrite the form structure unless clearly necessary
- State assumptions explicitly

7. Define verification steps
- Submit with valid data
- Submit with empty required fields
- Submit with invalid values
- Simulate API failure
- Verify loading state resets correctly
- Verify success and error UI behavior

8. Suggest test scenarios
- renders initial values correctly
- updates field state on change
- prevents invalid submission
- calls submit handler with expected payload
- shows loading state during async submit
- handles rejected submit request
- resets loading state after failure