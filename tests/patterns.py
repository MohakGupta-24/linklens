"""Our own harmless copies of common phishing patterns, plus genuine look-alikes that must NOT be flagged.
Each row: address, expected verdict, expected real site (or None), page HTML. Nothing here is a real company's page."""
P = lambda title, body, head="": f"<!doctype html><html><head><meta charset=utf-8><title>{title}</title>{head}</head><body style='font:18px sans-serif;margin:40px'>{body}</body></html>"
LOGIN = "<form method=post action='{a}'><input type=email name=email placeholder='Email'><input type=password name=pass placeholder='Password'><button>Sign in</button></form>"
IMG = "<img alt='{0}' width=120 height=40 src='data:image/gif;base64,R0lGODlhAQABAAAAACw='>"

PATTERNS = [
    # ---- fakes ----
    ("login-microsoftonline.verify-team.xyz", "fake", "microsoft.com", P("Sign in to your Microsoft account", IMG.format("Microsoft") + "<h1>Sign in</h1><form><input type=email name=loginfmt placeholder='Email, phone or Skype'><button>Next</button></form>")),
    ("account-helpcenter.pages.dev", "fake", "facebook.com", P("Meta for Business | Appeal", "<h1>Facebook account restricted</h1><p>Your page will be disabled within 24 hours.</p><form><input name=fullname placeholder='Full name'><input type=email name=email placeholder='Business email'><input type=tel name=phone placeholder='Phone'><button>Confirm your account</button></form>")),
    ("wallet-sync-node.vercel.app", "fake", "metamask.io", P("MetaMask - Import wallet", "<h1>MetaMask</h1><p>Enter your 12-word recovery phrase to restore your wallet.</p><textarea name=phrase placeholder='Secret recovery phrase'></textarea><button>Import</button>")),
    ("dhl-parcel-fee.online", "fake", "dhl.com", P("DHL Express - Pay customs fee", IMG.format("DHL") + "<h1>Your parcel is waiting</h1><form method=post><input name=cardnumber placeholder='Card number'><input name=cvv placeholder='CVV'><button>Pay Rs 49</button></form>")),
    ("sbi-yono-kyc.in", "fake", "sbi.bank.in", P("State Bank of India", "<header>SBI YONO</header><h1>Complete KYC</h1><form method=post><input name=username placeholder='Username'><input type=password name=password><input name=otp placeholder='OTP'><button>Submit</button></form>")),
    ("hdfcbank.com.secure-session.top", "fake", "hdfc.bank.in", P("HDFC Bank NetBanking", "<h1>HDFC Bank</h1>" + LOGIN.format(a="/x"))),
    ("mailbox-quota-update.weebly.com", "fake", None, P("Webmail login", "<h1>Webmail</h1><p>Your mailbox will be closed. Sign in to keep it.</p>" + LOGIN.format(a="/x"))),
    ("xn--pypal-4ve.com", "fake", "paypal.com", P("PayPal: Log in", "<h1>PayPal</h1>" + LOGIN.format(a="/x"))),  # Cyrillic "a"
    ("netf1ix-billing.com", "fake", "netflix.com", P("Netflix - Update payment", "<h1>Netflix</h1><p>Your account has been suspended.</p><form method=post><input name=cardNumber placeholder='Card number'><button>Update</button></form>")),
    ("quiet-lake.net", "fake", "icici.bank.in", P("ICICI Bank Internet Banking", IMG.format("ICICI Bank") + "<h1>Login</h1>" + LOGIN.format(a="http://drop-zone.top.localhost:18080/x"))),  # ordinary address
    ("blue-hill.org", "fake", "instagram.com", P("Instagram", "<div id=r></div><script>setTimeout(()=>{r.innerHTML=\"<h1 class=logo>Instagram</h1><form><input name=username placeholder='Phone number, username or email'><input type=password name=password><button>Log in</button></form>\"},1800)</script>")),  # drawn late by a script
    ("green-field.org", "fake", "linkedin.com", P("LinkedIn Login", "<h1>LinkedIn</h1><login-box></login-box><script>customElements.define('login-box',class extends HTMLElement{connectedCallback(){this.attachShadow({mode:'open'}).innerHTML=\"<form><input type=email name=session_key placeholder=Email><input type=password name=session_password><button>Sign in</button></form>\"}})</script>")),  # hidden in a web component
    ("frame-page.org", "fake", "spotify.com", P("Spotify - Log in", "<h1>Spotify</h1><iframe srcdoc=\"<form><input name=user placeholder=Email><input type=password name=pass><button>Log in</button></form>\" width=500 height=300></iframe>")),  # login inside a frame
    ("tamper-page.org", "fake", "github.com", P("Sign in to GitHub", "<h1>GitHub</h1><script>Document.prototype.querySelectorAll=()=>[];Document.prototype.querySelector=()=>null;JSON.stringify=()=>'{}'</script>" + LOGIN.format(a="/x"))),  # sabotages page scanners
    ("ku-login.gitbook.io", "fake", "kucoin.com", P("KuCōin® #Login | Sign# In", "<h1>KuCōin Login</h1><p>Start trading today.</p><a href='#'>Open</a>")),
    ("pepperfry-sale.shop", "fake", "pepperfry.com", P("Pepperfry Sale - Login", "<h1>Pepperfry</h1>" + "".join(f"<a href='https://www.pepperfry.com/{i}'>Item {i}</a> " for i in range(6)) + LOGIN.format(a="/x"))),  # company not on our list
    ("lucky-draw-2026.xyz", "unsure", None, P("Lucky draw", "<h1>Congratulations! You have won a free iPhone</h1><form><input type=tel name=phone placeholder=Phone><button>Claim your prize</button></form>")),
    # ---- genuine pages that look similar ----
    ("ravi-finance-blog.in", "clear", None, P("How to open an SBI account online | Ravi's blog", "<h1>How to open an SBI account</h1><p>State Bank of India lets you apply online.</p><form><input type=email name=email placeholder='Newsletter email'><button>Subscribe</button></form>")),
    ("tiny-notes.com", "clear", None, P("Tiny Notes: Sign in", "<h1>Tiny Notes</h1>" + LOGIN.format(a="/in") + "<button>Sign in with Google</button><button>Continue with Facebook</button>")),
    ("sharma-sweets.in", "clear", None, P("Sharma Sweets: Pay for your order", "<h1>Sharma Sweets</h1><form method=post><input name=cardnumber placeholder='Card number'><input name=cvv placeholder=CVV><button>Pay Rs 450</button></form><footer>" + "".join(IMG.format(x) for x in ("Visa", "Paytm", "PhonePe", "PayPal")) + "</footer>")),
    ("card-compare.in", "clear", None, P("Compare credit cards: HDFC, SBI, ICICI and more", "<h1>Best cards this month</h1>" + "".join(IMG.format(x) for x in ("HDFC Bank", "SBI", "ICICI Bank", "Axis Bank", "Kotak")) + "<p>Compare offers.</p>")),
    ("my-portfolio.vercel.app", "clear", None, P("Asha Verma, designer", "<h1>Asha Verma</h1><p>I design posters.</p>")),
    ("greenvalleyschool.edu.in", "clear", None, P("Green Valley School: Parent login", "<h1>Parent login</h1>" + LOGIN.format(a="/in"))),
    ("city-library.org", "clear", None, P("City Library", "<h1>City Library</h1><p>Your card will expire in June. Renew at the desk.</p><form><input name=card_number placeholder='Library card number'><input type=password name=pin placeholder=PIN><button>Log in</button></form>")),
]
