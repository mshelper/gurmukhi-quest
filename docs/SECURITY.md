# Security notes

Checked before this app is used with a real class. This is a classroom reading game, not a bank. The notes below are what the code actually does.

## What we store

Teachers: email, a bcrypt password hash, display name, timezone, and their classes.

Kids: a nickname they choose, character look, companion, and learning progress (coins, stars, streak, letter scores). No email, no password, no PIN, no picture login, no date of birth, and no real name field. The nickname can be anything they type. The join screen tells them a nickname is enough.

## Demo mode

When `DATABASE_URL` is unset, including on the Vercel preview, data stays in signed cookies in that browser. The signing key is in the source (`gurmukhi-quest-demo-v1`) because there is no server secret yet. Forging a cookie only builds a class inside that browser. There is no shared demo database to read other people's classes from.

A remembered device in demo mode still only sees the class stored in that browser.

The code TEST is reserved in demo mode. Entering it creates a sample class in that browser, with no teacher account. The teacher login button "View demo dashboard" opens that class. TEST is not treated specially once `DATABASE_URL` is set, and its code cannot be regenerated in demo mode.

## Real mode

When `DATABASE_URL` is set, `AUTH_SECRET` is required. Session and device tokens are 32 random bytes. The database stores an HMAC of the token, not the token. Cookies are `httpOnly`, `SameSite=Lax`, and `Secure` on HTTPS.

## Who can see what

Teacher routes load the teacher id from the session cookie. They do not trust an id sent by the browser.

- Class code regeneration updates a class only when `teacher_id` matches the session.
- Removing a student deletes a row only when that student's class belongs to the session teacher. Another teacher's id returns "not found".
- The dashboard query joins students through classes and filters on `teacher_id`.

Kid routes load the student and class from the student session. Progress updates use both ids, so a session cannot write another class.

The device cookie is separate. It is how the browser remembers a class after one successful code. Listing names uses that device's class id. Choosing a name checks that the student is in that class. The name list returns nickname and character only, not scores.

Anyone with the class code can see nicknames and open a name on that device. That is the login. There is no second secret. On a shared tablet, use Switch player when you are done.

Regenerating a class code stops new devices from using the old code. Devices that already remembered the class keep working.

## Rate limits

Stored with the class data (in Postgres when a database is on, in the demo cookie otherwise). Keys are HMACs, not raw IP addresses.

- Class code: 8 failures per 10 minutes per IP, and 12 failures per 10 minutes per code. Wrong codes wait a quarter second. The message does not say whether the code exists.
- Teacher login: 8 failures per 10 minutes per IP and per email.
- Teacher signup: 8 attempts per hour per IP.
- New nicknames: 10 per hour per device, and 40 students per class.
- Tapping a name: 40 per 10 minutes per device.

Demo limits apply inside that browser. Shared-database limits apply across devices.

## Other checks

- POST requests with an `Origin` that does not match `Host` are rejected.
- Passwords are 8 to 72 characters. Unknown emails still run a password compare.
- Response headers: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, camera and microphone and location disabled.
- Secrets are read from the environment at runtime. None are committed. `.env` is gitignored.

## Limits to know

The class code is four letters from an alphabet without I, L, and O, so it is easy to say out loud and also possible to guess if someone can try many codes. Rate limits slow that down. Do not treat the code as a high security secret.

Game scores are checked on the server against the round it created. A determined kid can still read the round in the browser devtools. That can inflate coins. It does not grant access to another class.

There is no teacher email verification and no password reset yet.
