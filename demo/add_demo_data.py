"""Fills a TreadBay shop with made-up customers, cars, tires, services and tickets.

    python add_demo_data.py                              the live app
    python add_demo_data.py http://localhost:5173        another copy of the app

It asks for a login, shows which shop it will fill, and waits for a yes. Everything goes through the
app's own API, so the app's rules apply. Running it again adds only what is missing.
Phone numbers are 555-01xx, which are reserved for fiction, and emails end in example.com.
"""
import getpass
import http.cookiejar
import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from decimal import ROUND_HALF_UP, Decimal

# size, brand and model, cost, price, in stock, reorder below, fill up to
TIRES = """
205/55R16 | Hankook Kinergy ST H735        |  68 |  96 | 12 | 4 | 16
205/55R16 | Michelin Defender2             | 112 | 152 |  8 | 4 | 12
205/60R16 | General AltiMAX RT45           |  74 | 104 |  8 | 4 | 12
215/55R16 | Continental TrueContact Tour   | 101 | 139 |  8 | 4 | 12
215/55R16 | Kumho Solus TA51a              |  72 | 101 |  3 | 4 | 12
245/75R16 | Falken Wildpeak A/T3W          | 124 | 169 |  8 | 4 | 12
215/55R17 | Bridgestone Turanza QuietTrack | 126 | 172 |  8 | 4 | 12
215/65R17 | Goodyear Assurance All-Season  |  98 | 136 |  4 | 4 |  8
225/50R17 | Hankook Kinergy ST H735        |  88 | 123 |  8 | 4 | 12
225/55R17 | General AltiMAX RT45           |  92 | 128 |  8 | 4 | 12
225/65R17 | Michelin Defender2             | 134 | 182 | 16 | 8 | 24
225/65R17 | Cooper Endeavor                |  97 | 134 | 14 | 8 | 24
225/65R17 | Bridgestone Blizzak WS90       | 128 | 175 |  6 | 8 | 16
235/50R17 | Kumho Solus TA51a              |  89 | 124 |  8 | 4 | 12
235/55R17 | Goodyear Assurance WeatherReady | 128 | 176 |  8 | 4 | 12
235/65R17 | Michelin CrossClimate2         | 149 | 204 | 12 | 4 | 16
235/65R17 | Cooper Endeavor                |  99 | 138 |  8 | 4 | 12
245/70R17 | Firestone Destination LE3      | 118 | 162 |  8 | 4 | 12
245/75R17 | BFGoodrich All-Terrain T/A KO2 | 172 | 234 |  8 | 4 | 12
265/70R17 | Falken Wildpeak A/T3W          | 148 | 202 | 12 | 4 | 16
265/70R17 | Michelin Defender LTX M/S2     | 176 | 239 |  8 | 4 | 12
215/55R18 | Hankook Kinergy ST H735        |  97 | 135 |  4 | 4 |  8
225/45R18 | Continental ExtremeContact DWS06 Plus | 148 | 203 | 8 | 4 | 12
235/45R18 | Michelin Pilot Sport All Season 4 | 171 | 232 |  8 | 4 | 12
235/45R18 | Hankook Kinergy ST H735        |  99 | 138 |  8 | 4 | 12
235/55R18 | Goodyear Eagle Sport All-Season | 131 | 179 | 8 | 4 | 12
235/60R18 | Bridgestone Turanza QuietTrack | 146 | 199 |  4 | 4 |  8
245/60R18 | Michelin CrossClimate2         | 168 | 229 |  8 | 4 | 12
245/60R18 | General Grabber HTS60          | 116 | 160 |  8 | 4 | 12
255/65R18 | Firestone Destination LE3      | 129 | 177 |  8 | 4 | 12
265/65R18 | Goodyear Wrangler Workhorse AT | 151 | 206 | 12 | 4 | 16
265/65R18 | Michelin Defender LTX M/S2     | 183 | 249 |  8 | 4 | 12
275/65R18 | Falken Wildpeak A/T3W          | 169 | 229 |  8 | 4 | 12
"""

# name, cost, price, in stock, reorder below, fill up to
PARTS = """
Rubber valve stem            |  0.60 |   4.00 | 150 | 50 | 200
Wheel weights (per wheel)    |  0.80 |   3.00 | 200 | 80 | 300
TPMS sensor, universal       | 24.00 |  55.00 |  18 |  8 |  24
TPMS service kit             |  2.50 |   8.00 |  40 | 16 |  60
Patch-plug, 1/4 in           |  1.10 |   6.00 |  60 | 20 | 100
Lug nut, chrome              |  1.40 |   4.50 |  80 | 40 | 120
Wiper blade, 22 in           |  7.50 |  18.00 |  14 |  8 |  24
Wiper blade, 26 in           |  8.50 |  20.00 |   5 |  8 |  24
Oil, full synthetic 0W-20 (qt) | 4.75 | 9.50 |  72 | 24 |  96
Oil filter, spin-on          |  4.20 |  11.00 |  22 | 10 |  30
Cabin air filter             |  8.00 |  24.00 |  12 |  6 |  18
Brake pads, front ceramic (set) | 38.00 | 79.00 | 7 | 4 | 12
Battery, group 35 AGM        | 138.00 | 209.00 |  4 |  2 |   6
"""

RATE = 150  # labor, per hour
FEE = "Tire disposal"
# each item is part, labor (hours) or misc (flat price): (kind, name, quantity, price); parts take their price from stock
CANNED = {
    "Mount and balance (4 tires)": [("misc", "Mount and balance", 4, 20), ("part", "Rubber valve stem", 4), ("part", "Wheel weights (per wheel)", 4), ("misc", FEE, 4, 3)],
    "Mount and balance (2 tires)": [("misc", "Mount and balance", 2, 20), ("part", "Rubber valve stem", 2), ("part", "Wheel weights (per wheel)", 2), ("misc", FEE, 2, 3)],
    "Mount and balance (1 tire)": [("misc", "Mount and balance", 1, 20), ("part", "Rubber valve stem", 1), ("part", "Wheel weights (per wheel)", 1), ("misc", FEE, 1, 3)],
    "Tire rotation": [("misc", "Rotate tires and set pressures", 1, 25)],
    "Rotate and rebalance": [("misc", "Rotate and rebalance", 4, 15), ("part", "Wheel weights (per wheel)", 4)],
    "Flat repair": [("misc", "Patch and rebalance", 1, 24), ("part", "Patch-plug, 1/4 in", 1)],
    "Wheel alignment": [("labor", "Four-wheel alignment", 0.7, RATE)],
    "TPMS sensor replacement": [("part", "TPMS sensor, universal", 1), ("labor", "Replace and program sensor", 0.3, RATE)],
    "TPMS service (4 wheels)": [("part", "TPMS service kit", 4), ("labor", "Rebuild and relearn sensors", 0.2, RATE)],
    "Seasonal changeover (tires on rims)": [("labor", "Swap four wheels", 0.4, RATE)],
    "Seasonal changeover (tires off rims)": [("misc", "Dismount, mount and balance", 4, 22), ("part", "Wheel weights (per wheel)", 4)],
    "Tire storage (one season)": [("misc", "Store four tires", 1, 80)],
    "Synthetic oil change (5 qt)": [("part", "Oil, full synthetic 0W-20 (qt)", 5), ("part", "Oil filter, spin-on", 1), ("labor", "Change oil and filter", 0.2, RATE)],
    "Front brake pads": [("part", "Brake pads, front ceramic (set)", 1), ("labor", "Replace front pads", 1, RATE)],
    "Brake inspection": [("misc", "Measure pads and rotors", 1, 30)],
    "Battery replacement": [("part", "Battery, group 35 AGM", 1), ("labor", "Replace and test battery", 0.3, RATE)],
    "Wiper blades (pair)": [("part", "Wiper blade, 22 in", 1), ("part", "Wiper blade, 26 in", 1)],
    "Cabin air filter": [("part", "Cabin air filter", 1), ("labor", "Replace filter", 0.1, RATE)],
}

# first, last, phone, street, city, zip, then one or more cars: year, make, model, trim, color, tire size
CUSTOMERS = """
Maya    | Torres    | 313-555-0111 | 1420 Alder Ct      | Detroit          | 48201 | 2021 Honda, CR-V, EX, Blue, 235/65R17
Sam     | Okafor    | 313-555-0112 | 88 Birchline Dr    | Detroit          | 48207 | 2018 Ford, F-150, XLT, Black, 265/70R17 ; 2016 Ford, Fusion, SE, Silver, 235/50R17
Priya   | Nair      | 248-555-0113 | 2305 Fernhollow Rd | Royal Oak        | 48067 | 2020 Toyota, Camry, SE, White, 235/45R18
Leo     | Martin    | 734-555-0114 | 517 Quarry Ln      | Ann Arbor        | 48103 | 2019 Honda, Civic, EX, Red, 215/55R16
Nora    | Haddad    | 313-555-0115 | 6011 Cedarwick Ave | Dearborn         | 48126 | 2020 BMW, 330i, , Gray, 225/45R18 ; 2019 Honda, Odyssey, EX-L, White, 235/60R18
Chris   | Walker    | 734-555-0116 | 940 Millrace St    | Livonia          | 48150 | 2017 Jeep, Grand Cherokee, Laredo, Green, 245/70R17
Dana    | Kim       | 248-555-0117 | 73 Larkmoor Blvd   | Troy             | 48084 | 2019 Subaru, Outback, 2.5i Premium, Silver, 225/65R17
Omar    | Reyes     | 313-555-0118 | 3312 Stonegate Pl  | Detroit          | 48210 | 2020 Chevrolet, Silverado 1500, LT, White, 265/65R18
Grace   | Bennett   | 586-555-0119 | 215 Willowmere Dr  | Warren           | 48089 | 2019 Chevrolet, Equinox, LT, Red, 225/65R17
Hassan  | Saleh     | 313-555-0120 | 7450 Orchard Bend  | Dearborn         | 48124 | 2020 Toyota, RAV4, XLE, Gray, 225/65R17 ; 2018 Toyota, Corolla, LE, Black, 205/55R16
Emily   | Novak     | 734-555-0121 | 1809 Pinecrest Way | Canton           | 48187 | 2018 Ford, Explorer, XLT, Blue, 245/60R18
Marcus  | Greene    | 313-555-0122 | 402 Foundry Row    | Detroit          | 48226 | 2019 Dodge, Charger, SXT, Black, 235/55R18
Linda   | Kowalski  | 586-555-0123 | 56 Hawthorn Cir    | Sterling Heights | 48310 | 2018 Chevrolet, Malibu, LT, Silver, 225/55R17
Andre   | Bishop    | 248-555-0124 | 9120 Copperfield Rd | Southfield      | 48075 | 2018 Chrysler, 300, Touring, White, 215/65R17
Sofia   | Mendez    | 313-555-0125 | 1177 Riverbend Ter | Detroit          | 48209 | 2017 Dodge, Grand Caravan, SXT, Red, 225/65R17
Tyler   | Brooks    | 734-555-0126 | 38 Granger Hill    | Ypsilanti        | 48197 | 2019 Toyota, Tacoma, SR5, Gray, 245/75R16
Fatima  | Aziz      | 313-555-0127 | 5208 Meadowlark St | Dearborn Heights | 48127 | 2020 Hyundai, Elantra, SEL, Blue, 205/55R16
Greg    | Patterson | 586-555-0128 | 670 Tamarack Dr    | Clinton Township | 48035 | 2021 Ram, 1500, Big Horn, Black, 275/65R18 ; 2020 Jeep, Wrangler, Sport, Orange, 245/75R17
Aisha   | Coleman   | 248-555-0129 | 2744 Bridgeton Ave | Pontiac          | 48341 | 2019 Nissan, Rogue, SV, White, 225/65R17
Peter   | Lindgren  | 248-555-0130 | 131 Summerfield Ln | Novi             | 48375 | 2021 Tesla, Model 3, Standard Range Plus, White, 235/45R18
Rosa    | Delgado   | 313-555-0131 | 8816 Vineyard Ct   | Detroit          | 48216 | 2017 Chevrolet, Cruze, LT, Gray, 205/55R16
Kevin   | O'Brien   | 734-555-0132 | 460 Thistledown Rd | Plymouth         | 48170 | 2019 Ford, Edge, SEL, Blue, 245/60R18
Hannah  | Schultz   | 586-555-0133 | 29 Maplecrest Blvd | Roseville        | 48066 | 2019 Mazda, CX-5, Touring, Red, 225/65R17
Jamal   | Foster    | 313-555-0134 | 3951 Harborview St | Detroit          | 48214 | 2019 GMC, Sierra 1500, SLE, Silver, 265/65R18
Wendy   | Chang     | 248-555-0135 | 706 Kestrel Way    | Farmington Hills | 48334 | 2019 Honda, Accord, LX, Black, 225/50R17
Victor  | Popescu   | 586-555-0136 | 1525 Lindenwood Dr | Warren           | 48092 | 2019 Volkswagen, Jetta, SE, White, 205/60R16
Tasha   | Reynolds  | 313-555-0137 | 244 Ashgrove Ave   | Detroit          | 48221 | 2019 Buick, Encore, Preferred, Blue, 215/55R18
Brian   | Hoffman   | 734-555-0138 | 6300 Fieldstone Rd | Westland         | 48185 | 2020 Chevrolet, Traverse, LT, Gray, 255/65R18
Yusuf   | Rahman    | 313-555-0139 | 918 Juniper Sq     | Hamtramck        | 48212 | 2018 Toyota, Camry, LE, Silver, 215/55R17
Claire  | Dubois    | 248-555-0140 | 55 Heronwood Ct    | Birmingham       | 48009 | 2019 Chrysler, Pacifica, Touring L, Gray, 235/65R17 ; 2017 Ford, Escape, SE, White, 235/55R17
"""

TAGS = {"Quote": "#1d4ed8", "Parts ordered": "#c2410c", "Waiting here": "#b91c1c", "Call customer": "#15803d", "Fleet": "#6d28d9"}
MIDDLE = ["Waiting on parts", "In the bay", "Ready for pickup"]
# phone, which car, column, odometer, tags, paid (none, half or full), how, services. "4 Cooper" means four Coopers in the car's size
TICKETS = [
    ("313-555-0111", 0, "Estimate", 41250, ["Quote"], None, None, ["4 Michelin CrossClimate2", "Mount and balance (4 tires)", "Wheel alignment"]),
    ("313-555-0122", 0, "Estimate", 58810, ["Quote"], None, None, ["4 Goodyear", "Mount and balance (4 tires)"]),
    ("734-555-0138", 0, "Estimate", 47390, [], None, None, ["Front brake pads", "Tire rotation"]),
    ("248-555-0135", 0, "Estimate", 52940, ["Call customer"], None, None, ["2 Hankook", "Mount and balance (2 tires)"]),
    ("313-555-0115", 1, "Waiting on parts", 63120, ["Parts ordered"], "half", "CARD", ["4 Bridgestone", "Mount and balance (4 tires)"]),
    ("586-555-0128", 0, "Waiting on parts", 39870, ["Parts ordered", "Fleet"], "half", "CARD", ["4 Falken", "Mount and balance (4 tires)", "Wheel alignment"]),
    ("734-555-0114", 0, "In the bay", 61480, ["Waiting here"], None, None, ["2 Continental", "Mount and balance (2 tires)", "Tire rotation"]),
    ("313-555-0120", 0, "In the bay", 44205, [], None, None, ["Synthetic oil change (5 qt)", "Rotate and rebalance", "Cabin air filter"]),
    ("313-555-0118", 0, "In the bay", 71660, ["Waiting here"], None, None, ["TPMS sensor replacement", "Flat repair"]),
    ("734-555-0116", 0, "Ready for pickup", 88430, ["Call customer"], "full", "CARD", ["Wheel alignment"]),
    ("248-555-0117", 0, "Ready for pickup", 56075, ["Call customer"], None, None, ["4 Bridgestone Blizzak", "Seasonal changeover (tires off rims)"]),
    ("586-555-0123", 0, "Ready for pickup", 69340, [], None, None, ["Battery replacement"]),
    ("586-555-0119", 0, "Invoice", 38715, [], "full", "CARD", ["4 Cooper", "Mount and balance (4 tires)"]),
    ("313-555-0112", 0, "Invoice", 82190, [], "full", "CARD", ["4 Michelin", "Mount and balance (4 tires)", "Wheel alignment"]),
    ("734-555-0126", 0, "Invoice", 54020, [], "full", "CASH", ["Flat repair"]),
    ("313-555-0127", 0, "Invoice", 33580, [], "full", "CASH", ["Synthetic oil change (5 qt)", "Tire rotation"]),
    ("248-555-0129", 0, "Invoice", 49905, [], "full", "CARD", ["2 Cooper", "Mount and balance (2 tires)"]),
    ("313-555-0139", 0, "Invoice", 66310, [], "full", "CARD", ["Brake inspection", "Wiper blades (pair)"]),
]


def rows(table):
    return [[cell.strip() for cell in line.split("|")] for line in table.strip().splitlines()]


def cents(amount):
    return Decimal(amount).quantize(Decimal("0.01"), ROUND_HALF_UP)


class Refused(Exception):
    pass


class App:
    def __init__(self, address):
        self.address = address.rstrip("/")
        self.cookies = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cookies))

    def send(self, method, path, body=None, form=False):
        headers = {"User-Agent": "treadbay-demo-data"}
        if method == "POST":
            token = next((c.value for c in self.cookies if c.name == "XSRF-TOKEN"), "")
            headers["X-XSRF-TOKEN"] = urllib.parse.unquote(token)
            if form:
                body = urllib.parse.urlencode(body).encode()
            else:
                headers["Content-Type"] = "application/json"
                body = json.dumps(body, default=float).encode()
        request = urllib.request.Request(self.address + path, data=body, headers=headers, method=method)
        try:
            with self.opener.open(request, timeout=30) as reply:
                text = reply.read().decode()
        except urllib.error.HTTPError as error:
            raise Refused(f"{method} {path}: {error.code} {error.read().decode()[:300]}") from None
        return json.loads(text) if text[:1] in ("{", "[") else None

    def login(self, email, password):
        self.send("GET", "/api/health")  # sets the security token cookie
        self.send("POST", "/api/auth/login", {"email": email, "password": password}, form=True)
        self.send("GET", "/api/health")  # the token changes after logging in
        return self.send("GET", "/api/auth/me")

    def get(self, path):
        return self.send("GET", f"/api/shops/{self.shop}{path}")

    def post(self, path, body=None):
        return self.send("POST", f"/api/shops/{self.shop}{path}", body)


def add_inventory(app):
    wanted = [(f"{size} {name}", *numbers) for size, name, *numbers in rows(TIRES)] + [tuple(r) for r in rows(PARTS)]
    have = {item["name"] for item in app.get("/inventory")}
    missing = [item for item in wanted if item[0] not in have]
    for name, cost, price, quantity, low, high in missing:
        app.post("/inventory", {"name": name, "cost": Decimal(cost), "price": Decimal(price), "quantity": int(quantity),
                                "minQty": int(low), "maxQty": int(high)})
    print(f"Inventory: added {len(missing)} of {len(wanted)}")
    return {item["name"]: item for item in app.get("/inventory")}


def build_items(items, stock):
    built = []
    for kind, name, quantity, *price in items:
        item = {"kind": kind, "name": name, "qty": quantity}
        if kind == "part":
            item.update(inventoryId=stock[name]["id"], price=stock[name]["price"])
        else:
            item["price"] = price[0]
        built.append(item)
    return built


def add_canned_services(app, stock):
    # saving replaces the whole list, so the services already there are sent back with the new ones
    current = app.get("/services")
    have = {service["name"] for service in current}
    missing = [{"name": name, "items": json.dumps(build_items(items, stock))} for name, items in CANNED.items() if name not in have]
    if missing:
        app.post("/services", {"services": current + missing})
    print(f"Canned services: added {len(missing)} of {len(CANNED)}")


def add_customers(app):
    """Returns the customer id and the cars, with their tire sizes, by phone number."""
    people, added, cars_added = {}, 0, 0
    for number, (first, last, phone, street, city, zip_code, cars) in enumerate(rows(CUSTOMERS), 1):
        found = next((c for c in app.get(f"/customers?q={phone}") if c["phone"] == phone and c["name"] == f"{first} {last}"), None)
        if not found:
            email = f"{first}.{last}@example.com".lower().replace("'", "")
            found = app.post("/customers", {"firstName": first, "lastName": last, "phone": phone, "email": email,
                                            "address": street, "city": city, "state": "MI", "zip": zip_code})
            added += 1
        owned = []
        for letter, car in zip("ABC", cars.split(";")):
            year_make, model, trim, color, size = [part.strip() for part in car.split(",")]
            year, make = year_make.split(" ", 1)
            plate = f"DEMO{number:02}{letter}"
            existing = next((c for c in found["cars"] if c["plate"] == plate), None)
            if not existing:
                existing = app.post(f"/customers/{found['id']}/cars", {"year": int(year), "make": make, "model": model, "trim": trim,
                                                                       "color": color, "plate": plate, "plateState": "MI", "vin": ""})
                cars_added += 1
            owned.append((existing["id"], size))
        people[phone] = (found["id"], owned)
    print(f"Customers: added {added} of {len(people)}, with {cars_added} cars")
    return people


def service_line(text, size, stock, profile):
    """A canned service by name, or tires such as "4 Cooper". The price is worked out the way the ticket screen does it."""
    if text in CANNED:
        name, items = text, build_items(CANNED[text], stock)
    else:
        quantity, brand = text.split(" ", 1)
        name = next(n for n in stock if n.startswith(f"{size} {brand}"))
        items = build_items([("part", name, int(quantity))], stock)
    amount = lambda item: cents(Decimal(str(item["qty"])) * Decimal(str(item["price"])))
    base = sum(map(amount, items))
    labor = sum(amount(i) for i in items if i["kind"] == "labor")
    rate, tax_labor = Decimal(str(profile["taxRate"] or 0)), bool(profile["taxLabor"])
    tax = cents((base if tax_labor else base - labor) * rate / 100)
    extra = {"base": float(base), "kind": "discount", "value": 0, "percent": False, "rate": float(rate), "taxLabor": tax_labor}
    return {"name": name, "price": base + tax, "items": json.dumps(items), "extra": json.dumps(extra)}


def add_tickets(app, people, stock):
    profile, board = app.get("/profile"), app.get("/board")
    if not board["columns"]:
        board["columns"] = [{"id": name.lower().replace(" ", "-"), "name": name} for name in MIDDLE]
    column_ids = {c["name"]: c["id"] for c in board["columns"]} | {"Estimate": "estimate", "Invoice": "invoice"}
    added = 0
    for phone, car_number, column, odometer, tags, paid, method, services in TICKETS:
        customer, cars = people[phone]
        car, size = cars[car_number]
        # a ticket left half-made by an interrupted run has no payment or column yet, so it is finished here
        ticket = next(iter(app.get(f"/tickets?customerId={customer}&vehicleId={car}")), None)
        if ticket and any(p["ticketId"] == ticket["id"] for p in board["placements"]):
            continue
        lines = [service_line(text, size, stock, profile) for text in services]
        total = sum(line["price"] for line in lines)
        if ticket:
            ticket_id, already = ticket["id"], Decimal(str(ticket["paid"]))
        else:
            ticket_id, already = app.post("/tickets")["id"], Decimal(0)
            app.post(f"/tickets/{ticket_id}", {"customerId": customer, "vehicleId": car, "services": lines, "odoIn": odometer, "odoOut": None,
                                               "tags": [{"name": t, "color": TAGS[t]} for t in tags]})
        due = {"full": total, "half": cents(total / 2), None: Decimal(0)}[paid] - already
        if due > 0:
            app.post(f"/tickets/{ticket_id}/payments", {"method": method, "amount": due})
        board["placements"].append({"ticketId": ticket_id, "columnId": column_ids.get(column, "estimate")})
        app.post("/board", board)
        added += 1
    print(f"Tickets: added {added} of {len(TICKETS)}")


def main():
    if len(sys.argv) > 2 or sys.argv[1:] in (["-h"], ["--help"]):
        sys.exit(__doc__)
    app = App(sys.argv[1] if len(sys.argv) == 2 else "https://treadbay.alisadco.com")
    email = input("Email: ").strip()
    password = getpass.getpass("Password (stays hidden while you type): ")
    try:
        me = app.login(email, password)
        shop = next((s for s in me["shops"] if s["id"] == me["defaultShopId"]), None)
        if not shop:
            sys.exit("This account has no shop selected. Create or pick one in TreadBay first.")
        if input(f'Add demo data to the shop "{shop["name"]}" at {app.address}? Type yes: ').strip().lower() != "yes":
            sys.exit("Nothing was added.")
        app.shop = shop["id"]
        stock = add_inventory(app)
        add_canned_services(app, stock)
        add_tickets(app, add_customers(app), stock)
    except Refused as problem:
        sys.exit("Wrong email or password." if "/auth/login: 401" in str(problem) else f"Stopped: {problem}\nIt is safe to run this again.")
    except urllib.error.URLError as problem:
        sys.exit(f"Could not reach {app.address}: {problem.reason}")
    print("Done. Refresh TreadBay to see it.")


if __name__ == "__main__":
    main()
