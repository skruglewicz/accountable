"""The records the app starts with: a year in the life of an imagined firm selling IT services to other businesses.

People, deals and conversations are written out below. Dates are worked out from the day the data is loaded, so there's
always something overdue, due today and coming up. Ids, statuses and stage histories follow from the deals.
"""

from calendar import monthrange
from datetime import date, datetime, time, timedelta

from sqlalchemy import Table

from app.db import OPEN_STAGES, STAGES, activities, contacts, deals, organizations, stage_changes
from app.rules import USUAL_PROBABILITY

# Name, web name, industry, notes, and people: name, job title, and status unless they've bought something.
COMPANIES = [
    (
        "Tarn Logistics",
        "tarn",
        "Logistics",
        "Four warehouses. Night shifts, so changes happen at weekends.",
        [
            ("Priya Shah", "Operations director", "qualified"),
            ("Leon Marsh", "IT manager", "lead"),
            ("Greta Holm", "Finance manager", "lead"),
        ],
    ),
    (
        "Kestrel Hotels",
        "kestrel",
        "Hospitality",
        "Twelve hotels. Busy from May to September.",
        [
            ("Omar Bell", "IT manager", "qualified"),
            ("Sofia Reyes", "Group operations manager", "qualified"),
            ("Dev Anand", "Purchasing lead", "lead"),
        ],
    ),
    (
        "Birchwood Dental Group",
        "birchwood",
        "Healthcare",
        "Nine clinics. Patient records must stay on their own servers.",
        [
            ("Hannah Cole", "Practice director", "qualified"),
            ("Marcus Webb", "Systems administrator", "lead"),
            ("Yuki Mori", "Clinic manager", "lead"),
        ],
    ),
    (
        "Northgate Foods",
        "northgate",
        "Manufacturing",
        "Two plants, both running round the clock.",
        [
            ("Ingrid Solberg", "Plant manager", "qualified"),
            ("Tomas Novak", "Head of IT", "qualified"),
            ("Ruth Adeyemi", "Finance director", "lead"),
        ],
    ),
    (
        "Lumen & Pike",
        "lumenpike",
        "Legal",
        "Law firm. Every supplier signs their confidentiality terms.",
        [
            ("Clara Pike", "Managing partner", "qualified"),
            ("Simon Achebe", "Office manager", "lead"),
            ("Nadia Rahman", "Knowledge manager", "lead"),
        ],
    ),
    (
        "Harbor Street Capital",
        "harborstreet",
        "Finance",
        "Audited every spring. Security questions come first.",
        [
            ("Victor Lang", "Chief operating officer", "qualified"),
            ("Amara Obi", "Head of compliance", "qualified"),
            ("Joel Stein", "IT director", "lead"),
        ],
    ),
    (
        "Fernhill Schools Trust",
        "fernhill",
        "Education",
        "Six schools. Budgets are set in June.",
        [
            ("Alice Tran", "Trust business manager", "qualified"),
            ("Peter Lowe", "Network manager", "lead"),
            ("Maya Quinn", "Head of digital learning", "lead"),
        ],
    ),
    (
        "Copperline Builders",
        "copperline",
        "Construction",
        "Site offices move every few months.",
        [
            ("Dan Whitlock", "Commercial director", "qualified"),
            ("Rosa Medina", "Project controls lead", "qualified"),
            ("Ewan Grant", "Site manager", "lead"),
        ],
    ),
    (
        "Mistral Outdoor",
        "mistral",
        "Retail",
        "Eighteen stores and a growing web shop.",
        [("Elena Petrova", "Head of e-commerce", "qualified"), ("Noah Fraser", "Retail systems manager", "lead")],
    ),
    (
        "Solway Energy",
        "solway",
        "Energy",
        "Wind and solar sites, many with poor signal.",
        [("Fiona Kerr", "Head of field operations", "qualified"), ("Isaac Boateng", "Data manager", "lead")],
    ),
    (
        "Bluebell Care Homes",
        "bluebell",
        "Healthcare",
        "Prefers a phone call to email.",
        [("Janet Osei", "Operations manager", "qualified"), ("Liam Doyle", "Finance manager", "lead")],
    ),
    (
        "Atlas Freight",
        "atlasfreight",
        "Logistics",
        "Introduced to us by Tarn Logistics.",
        [("Karim Haddad", "Managing director", "qualified"), ("Beth Lawson", "Transport planner", "lead")],
    ),
    (
        "Quarry Lane Studios",
        "quarrylane",
        "Media",
        "Large video files, and deadlines that move.",
        [("Theo Lindqvist", "Head of production", "qualified"), ("Aisha Malik", "Studio manager", "lead")],
    ),
    (
        "Pinecrest Insurance",
        "pinecrest",
        "Finance",
        "Three bids needed for anything over $50,000.",
        [("Gordon Hayes", "Head of technology", "qualified"), ("Lucia Romano", "Claims director", "qualified")],
    ),
    (
        "Tidewater Marine",
        "tidewater",
        "Manufacturing",
        "Boat builder. Family owned.",
        [("Bridget Nolan", "Managing director", "qualified"), ("Sam Okafor", "Workshop manager", "lead")],
    ),
    (
        "Greenway Transit",
        "greenway",
        "Transport",
        "Bus operator with three depots.",
        [("Miriam Katz", "Head of customer systems", "qualified"), ("Paulo Teixeira", "Depot manager", "lead")],
    ),
    (
        "Oakhurst Property",
        "oakhurst",
        "Real estate",
        "Manages 40 office buildings.",
        [("Rachel Kim", "Head of building services", "qualified"), ("Adrian Cross", "Portfolio manager", "lead")],
    ),
    (
        "Silverbrook Labs",
        "silverbrook",
        "Healthcare",
        "Testing lab. Changes need a written plan.",
        [("Dr. Neil Varma", "Laboratory director", "qualified"), ("Kate Ellison", "Quality manager", "lead")],
    ),
    (
        "Juniper & Rye",
        "juniperrye",
        "Hospitality",
        "Restaurant group with eleven sites.",
        [("Marco Bianchi", "Operations director", "qualified"), ("Zara Hussain", "People manager", "lead")],
    ),
    (
        "Redfern Textiles",
        "redfern",
        "Manufacturing",
        "Replacing a stock system from 2009.",
        [("Wendy Cho", "Supply chain manager", "qualified"), ("Oliver Stone", "Accounts manager", "lead")],
    ),
    (
        "Beacon Recruitment",
        "beacon",
        "Professional services",
        "Offices in five cities.",
        [("Grace Mbeki", "Chief executive", "qualified"), ("Finn Larsen", "Office systems lead", "lead")],
    ),
    (
        "Castle Hill Museum",
        "castlehill",
        "Education",
        "Funded by grants, so timing depends on them.",
        [("Eleanor Finch", "Director", "qualified"), ("Jorge Santos", "Visitor services manager", "lead")],
    ),
    (
        "Ironbridge Engineering",
        "ironbridge",
        "Construction",
        "Works on public projects, with formal tenders.",
        [("Stephen Ward", "Engineering director", "qualified"), ("Lena Fischer", "Document controller", "lead")],
    ),
    (
        "Wildflower Cosmetics",
        "wildflower",
        "Retail",
        "Sells mostly online. Peaks in November.",
        [("Chloe Martin", "Founder", "qualified"), ("Ravi Menon", "Warehouse manager", "lead")],
    ),
    (
        "Summit Accounting",
        "summit",
        "Professional services",
        "Can't change anything in January or April.",
        [("Diane Foster", "Senior partner", "qualified"), ("Kofi Asante", "Practice manager", "lead")],
    ),
]
INDEPENDENT = [("Tessa Bloom", "Consultant", "lead"), ("Hugo Ferrand", "Interim IT director", "lead")]

# Main contact, name, value, stages passed through (first letters, G for Negotiation), and when.
STAGE = {"N": "New", "Q": "Qualified", "P": "Proposal", "G": "Negotiation", "W": "Won", "L": "Lost"}
# When: how many months ago the deal closed, and how far through that month.
CLOSED = [
    ("Omar Bell", "Guest Wi-Fi for six hotels", 48500, "NQPGW", 0, 0.35),
    ("Diane Foster", "Secure client portal", 31000, "NQPW", 0, 0.7),
    ("Victor Lang", "Security review", 18500, "NQPGW", 1, 0.2),
    ("Priya Shah", "Warehouse handheld scanners", 36000, "NQPGW", 1, 0.5),
    ("Grace Mbeki", "Cloud phone system", 22000, "NQPW", 1, 0.85),
    ("Alice Tran", "Classroom network refresh", 64000, "NQPGW", 2, 0.3),
    ("Chloe Martin", "Peak season web support", 14500, "NQW", 2, 0.75),
    ("Tomas Novak", "Plant monitoring dashboards", 57500, "NQPGW", 3, 0.4),
    ("Rachel Kim", "Building access upgrade", 28000, "NQPGW", 3, 0.8),
    ("Hannah Cole", "Patient records backup", 33500, "NQPGW", 4, 0.15),
    ("Dan Whitlock", "Mobile site offices", 26000, "NQPW", 4, 0.5),
    ("Karim Haddad", "Fleet tracking setup", 19500, "NQPW", 4, 0.9),
    ("Clara Pike", "Document management system", 72000, "NQPGW", 5, 0.45),
    ("Janet Osei", "Care home phone lines", 16500, "NQW", 5, 0.7),
    ("Omar Bell", "Booking system support", 24000, "NQPW", 6, 0.3),
    ("Amara Obi", "Compliance reporting", 41000, "NQPGW", 6, 0.65),
    ("Fiona Kerr", "Field tablets and training", 38000, "NQPGW", 7, 0.25),
    ("Bridget Nolan", "Design office workstations", 21500, "NQPW", 7, 0.8),
    ("Miriam Katz", "Ticketing help desk", 45000, "NQPGW", 8, 0.2),
    ("Tomas Novak", "Server room move", 29500, "NQPGW", 8, 0.55),
    ("Marco Bianchi", "Tills for eleven restaurants", 34000, "NQPW", 8, 0.9),
    ("Gordon Hayes", "Claims system hosting", 88000, "NQPGW", 9, 0.5),
    ("Priya Shah", "Warehouse Wi-Fi survey", 9500, "NW", 10, 0.3),
    ("Dr. Neil Varma", "Lab data storage", 27500, "NQPGW", 10, 0.75),
    ("Victor Lang", "Office network support", 32000, "NQPW", 11, 0.4),
    ("Theo Lindqvist", "Video storage expansion", 23000, "NQPW", 11, 0.8),
    ("Elena Petrova", "Loyalty app hosting", 42000, "NQPGL", 0, 0.5),
    ("Sam Okafor", "Workshop tablets", 8500, "NL", 1, 0.6),
    ("Lucia Romano", "Call recording", 26500, "NQPL", 2, 0.5),
    ("Jorge Santos", "Visitor counting", 12000, "NQL", 3, 0.6),
    ("Stephen Ward", "Drawing archive", 54000, "NQPGL", 4, 0.7),
    ("Beth Lawson", "Route planning trial", 7500, "NL", 5, 0.25),
    ("Rosa Medina", "Site camera network", 39000, "NQPL", 6, 0.5),
    ("Zara Hussain", "Staff rota system", 15500, "NQL", 7, 0.45),
    ("Wendy Cho", "Stock system replacement", 91000, "NQPGL", 8, 0.7),
    ("Paulo Teixeira", "Depot Wi-Fi", 11000, "NL", 9, 0.4),
    ("Eleanor Finch", "Online collections", 47000, "NQPL", 10, 0.5),
    ("Adrian Cross", "Tenant portal", 35500, "NQL", 11, 0.6),
]
# When: days from today to the expected close date, so a minus is late. Some have a probability set by hand.
OPEN = [
    ("Leon Marsh", "Dock scheduling screens", 17500, "N", 62),
    ("Dev Anand", "Conference room screens", 23500, "N", 75),
    ("Maya Quinn", "Pupil laptop scheme", 82000, "N", 88),
    ("Isaac Boateng", "Turbine data archive", 44000, "N", 70),
    ("Aisha Malik", "Edit suite support plan", 13500, "N", 48),
    ("Finn Larsen", "Laptop replacement", 37000, "N", 55),
    ("Ravi Menon", "Barcode printers", 6500, "N", 27),
    ("Tessa Bloom", "Shared office setup", 9000, "N", 34),
    ("Kate Ellison", "Sample tracking", 52000, "N", -2),
    ("Priya Shah", "Warehouse network upgrade", 58000, "NQ", 45),
    ("Sofia Reyes", "Hotel phone replacement", 61000, "NQ", 52),
    ("Marcus Webb", "Clinic network support", 27000, "NQ", 38),
    ("Lucia Romano", "Claims photo uploads", 33000, "NQ", 66),
    ("Rosa Medina", "Tender document library", 24500, "NQ", 20),
    ("Eleanor Finch", "Gallery audio guides", 18000, "NQ", 80),
    ("Wendy Cho", "Loom maintenance records", 29000, "NQ", 41),
    ("Kofi Asante", "Laptop encryption", 12500, "NQ", -6),
    ("Miriam Katz", "Real-time bus information", 95000, "NQPQ", 90),
    ("Elena Petrova", "Web shop search", 46500, "NQP", 24),
    ("Stephen Ward", "Project cost reporting", 53500, "NQP", 31),
    ("Hannah Cole", "Appointment reminders", 21000, "NQP", 17, 65),
    ("Gordon Hayes", "Disaster recovery plan", 67000, "NQP", 58),
    ("Karim Haddad", "Customs paperwork system", 39500, "NQP", 36),
    ("Marco Bianchi", "Online table booking", 28500, "NQP", -9),
    ("Rachel Kim", "Energy use reporting", 43500, "NQP", 47),
    ("Joel Stein", "Staff identity checks", 25500, "NQLP", 29),
    ("Fiona Kerr", "Remote site connectivity", 98500, "NQPG", 12),
    ("Ingrid Solberg", "Production line alerts", 74000, "NQPG", 16, 80),
    ("Clara Pike", "Case file search", 49000, "NQPG", 9),
    ("Alice Tran", "Trust-wide help desk", 56000, "NQPG", 21),
    ("Janet Osei", "Medication records", 31500, "NQPG", -15, 60),
    ("Dan Whitlock", "Safety reporting app", 34500, "NQPG", -4),
]

# Said early in a deal, just before it closed, and about people rather than deals. {name} is the contact's first name.
EARLY = [
    ("call", "First call with {name}. They want something simple that their team can run without us."),
    ("email", "Sent {name} the overview and two customer stories."),
    ("note", "{name} is the main decision maker, with sign-off from finance."),
    ("call", "{name} walked me through how it works today. Mostly spreadsheets."),
    ("email", "{name} asked for a rough price before going further. Sent a range."),
    ("note", "Current supplier's contract ends in the spring, so timing matters."),
    ("call", "Talked about scope with {name}. Start small, then add the other sites."),
    ("note", "Two other suppliers are being asked as well."),
    ("email", "{name} sent over their list of requirements. Nothing we can't do."),
    ("call", "{name} was worried about downtime. Explained how we work in stages."),
    ("note", "Budget is agreed in principle."),
    ("email", "Shared the security questionnaire answers with {name}."),
    ("call", "Good first conversation. {name} heard about us from another customer."),
    ("note", "Site visit done. Cabling is better than expected."),
    ("email", "Sent {name} notes from our meeting and the next steps."),
    ("note", "They'd like the work finished before their busy season."),
    ("call", "{name} asked whether training is included. It is, for the first month."),
]
WON = [
    ("call", "{name} said yes on the phone. Paperwork to follow."),
    ("email", "Received the signed agreement from {name}."),
    ("note", "Start date agreed. Handing over to the delivery team."),
    ("call", "Went through the final terms with {name}. No changes."),
    ("email", "{name} confirmed the purchase order is on its way."),
    ("note", "Chosen over two other suppliers because of the support plan."),
]
LOST = [
    ("call", "{name} told me they're staying with their current supplier."),
    ("email", "{name} wrote to say the budget has gone to another project."),
    ("note", "Lost on price. Worth another try next year."),
    ("call", "{name} said the project is on hold with no new date."),
    ("note", "They've decided to build it themselves."),
    ("email", "{name} thanked us for the proposal and chose a larger supplier."),
]
ABOUT_PEOPLE = [
    ("Greta Holm", "note", "Handles invoices for all four warehouses."),
    ("Yuki Mori", "call", "Introduced myself. Runs the two busiest clinics."),
    ("Ruth Adeyemi", "email", "Sent our payment terms, as asked."),
    ("Simon Achebe", "note", "Best person to book meetings with the partners."),
    ("Nadia Rahman", "email", "Shared our guide to moving old case files."),
    ("Peter Lowe", "call", "Talked about the network at the two older schools."),
    ("Ewan Grant", "note", "Met on site. Prefers messages before 8 am."),
    ("Noah Fraser", "email", "Sent details of our store support plan."),
    ("Liam Doyle", "call", "Asked how our support is billed. Monthly, in advance."),
    ("Oliver Stone", "note", "Looks after supplier accounts. New in the role."),
    ("Lena Fischer", "email", "Sent our tender documents for their files."),
    ("Hugo Ferrand", "call", "Between roles, and happy to introduce us to his next team."),
    ("Tessa Bloom", "note", "Met at the small business fair."),
    ("Omar Bell", "call", "Quarterly review. Happy with response times."),
    ("Victor Lang", "email", "Sent the yearly service report."),
    ("Priya Shah", "note", "Agreed to be a reference for other logistics firms."),
    ("Tomas Novak", "call", "Checked in after the server move. No problems."),
    ("Clara Pike", "email", "Passed on thanks from the partners for the smooth start."),
    ("Diane Foster", "note", "Away for most of January."),
    ("Chloe Martin", "call", "Thinking about opening a second warehouse next year."),
    ("Theo Lindqvist", "email", "Shared tips for keeping video storage tidy."),
    ("Bridget Nolan", "note", "Her son is joining the business this summer."),
    ("Grace Mbeki", "call", "Opening a sixth office. Will need phones there."),
    ("Amara Obi", "email", "Sent the updated data protection statement."),
    ("Karim Haddad", "note", "Knows most of the haulage firms in the region."),
    ("Dr. Neil Varma", "call", "Asked about storing images as well as results."),
    ("Rachel Kim", "email", "Invited her to our customer morning."),
    ("Adrian Cross", "note", "Open to talking again once the new budget is set."),
]
# What needs doing next, about a deal or a person: how many days ago it was said, and how many days ahead it's due.
FOLLOW_UPS = [
    ("Medication records", "call", "Janet needs the revised quote before she can sign. Send it over.", 11, -6),
    (
        "Safety reporting app",
        "email",
        "Dan has questions about the contract terms. Call him to go through them.",
        8,
        -3,
    ),
    ("Online table booking", "note", "No answer since the proposal went out. Try Marco by phone.", 9, -2),
    ("Leon Marsh", "email", "Promised Leon a list of screens that work in the cold store.", 5, -1),
    ("Case file search", "call", "Clara takes this to the partners today. Ring her afterwards.", 3, 0),
    ("Appointment reminders", "note", "Check that Hannah's team could open the demo.", 4, 0),
    ("Remote site connectivity", "call", "Fiona wants a final price for all nine sites.", 2, 1),
    ("Production line alerts", "email", "Send Ingrid the installation plan for both plants.", 1, 2),
    ("Web shop search", "call", "Show Elena the search demo with their own products.", 3, 3),
    ("Trust-wide help desk", "note", "Alice has the board meeting next week. Ask how it went.", 2, 6),
    ("Warehouse network upgrade", "call", "Book the site survey with Priya.", 1, 5),
    ("Customs paperwork system", "email", "Karim is comparing us with one other firm. Check in.", 4, 8),
    ("Sofia Reyes", "call", "Sofia is back from leave then. Arrange a visit to the Bristol hotel.", 6, 10),
    ("Hugo Ferrand", "email", "Hugo starts his new role soon. Say hello and offer a meeting.", 7, 13),
]


def rows(today: date) -> dict[Table, list[dict]]:
    """Every sample record, with its dates worked out from today. The same on every load, apart from the dates."""

    def at(day: date, hour: int, minute: int = 0) -> datetime:
        """In local time. Today's only entries are deals closed on the 1st of a month, just after midnight so they're past."""
        return datetime.combine(day, time(hour, minute) if day < today else time()).astimezone()

    company_rows, people_rows = companies_and_people(at(today - timedelta(days=430), 9))
    deal_rows, change_rows, activity_rows = [], [], []
    person_named = {person["name"]: person for person in people_rows}

    def say(
        kind: str, text: str, when: datetime, about: dict, follow_up: date | None = None, done: datetime | None = None
    ):
        is_deal = "stage" in about
        activity_rows.append(
            {
                "id": len(activity_rows) + 1,
                "type": kind,
                "description": text,
                "occurred_at": when,
                "contact_id": None if is_deal else about["id"],
                "deal_id": about["id"] if is_deal else None,
                "follow_up_date": follow_up,
                "done_at": done,
                "created_at": when,
                "updated_at": done or when,
            }
        )

    for number, (person, name, value, letters, *when) in enumerate([*CLOSED, *OPEN], start=1):
        stages = [STAGE[letter] for letter in letters]
        contact = person_named[person]
        minute = number * 17 % 60
        if stages[-1] in OPEN_STAGES:
            close_date = today + timedelta(days=when[0])
            # The last stage change was some days ago: a deal spends about as long in the stage it's in now as in the others.
            length = 4 + 14 * (len(stages) - 1) + number * 7 % 15
            started = today - timedelta(days=length)
            days = [started + timedelta(days=length * step // len(stages)) for step in range(1, len(stages))]
            probability = when[1] if len(when) > 1 else USUAL_PROBABILITY[stages[-1]]
        else:
            months_ago, how_far = when
            close_date = day_in_month(today, int(months_ago), how_far)
            length = 25 + number * 11 % 45
            started = close_date - timedelta(days=length)
            days = [started + timedelta(days=length * step // (len(stages) - 1)) for step in range(1, len(stages))]
            probability = USUAL_PROBABILITY[stages[-1]]

        changed = [at(day, 16, minute) for day in days]
        created = at(started, 9, minute)
        deal = {
            "id": number,
            "name": name,
            "organization_id": contact["organization_id"],
            "contact_id": contact["id"],
            "stage": stages[-1],
            "value": value,
            "probability": probability,
            "close_date": close_date,
            "furthest_stage": max((stage for stage in stages if stage in OPEN_STAGES), key=OPEN_STAGES.index),
            "created_at": created,
            "updated_at": changed[-1] if changed else created,
        }
        deal_rows.append(deal)
        for before, after, moment in zip(stages[:-1], stages[1:], changed, strict=True):
            change_rows.append(
                {
                    "id": len(change_rows) + 1,
                    "deal_id": number,
                    "from_stage": before,
                    "to_stage": after,
                    "changed_at": moment,
                }
            )
        if stages[-1] == "Won":
            contact["status"] = "customer"

        first_name = person.removeprefix("Dr. ").split()[0]
        kind, text = EARLY[number % len(EARLY)]
        chase = started + timedelta(days=3)
        if number % 4 == 0 and chase < today:
            say(kind, text.format(name=first_name), at(started, 11, minute), deal, chase, at(chase, 14, minute))
        else:
            say(kind, text.format(name=first_name), at(started, 11, minute), deal)
        if stages[-1] not in OPEN_STAGES:
            endings = WON if stages[-1] == "Won" else LOST
            kind, text = endings[number % len(endings)]
            say(kind, text.format(name=first_name), at(close_date - timedelta(days=1), 15, minute), deal)

    for number, (person, kind, text) in enumerate(ABOUT_PEOPLE):
        say(
            kind,
            text,
            at(today - timedelta(days=5 + number * 37 % 170), 10 + number % 6, number * 23 % 60),
            person_named[person],
        )
    subjects = person_named | {deal["name"]: deal for deal in deal_rows}
    for number, (subject, kind, text, days_ago, due) in enumerate(FOLLOW_UPS):
        said = at(today - timedelta(days=days_ago), 9 + number % 8, number * 13 % 60)
        say(kind, text, said, subjects[subject], today + timedelta(days=due))

    # Open columns start with what's due soonest, and closed ones with the latest.
    for stage in STAGES:
        column = sorted((deal for deal in deal_rows if deal["stage"] == stage), key=lambda deal: deal["close_date"])
        for place, deal in enumerate(column if stage in OPEN_STAGES else reversed(column)):
            deal["position"] = place

    return {
        organizations: company_rows,
        contacts: people_rows,
        deals: deal_rows,
        activities: activity_rows,
        stage_changes: change_rows,
    }


def companies_and_people(beginning: datetime) -> tuple[list[dict], list[dict]]:
    """Every organization and contact, all added at the beginning."""
    company_rows, people_rows = [], []
    for name, web, industry, notes, people in [*COMPANIES, (None, None, None, None, INDEPENDENT)]:
        if name:
            company_rows.append(
                {
                    "id": len(company_rows) + 1,
                    "name": name,
                    "website": f"https://{web}.example.com",
                    "industry": industry,
                    "notes": notes,
                    "created_at": beginning,
                    "updated_at": beginning,
                }
            )
        for person, job_title, status in people:
            address = person.removeprefix("Dr. ").lower().replace(" ", ".")
            number = len(people_rows) + 1
            people_rows.append(
                {
                    "id": number,
                    "name": person,
                    "email": f"{address}@{web + '.' if web else ''}example.com",
                    "phone": f"(555) 555-01{number:02}",
                    "job_title": job_title,
                    "status": status,
                    "organization_id": len(company_rows) if name else None,
                    "created_at": beginning,
                    "updated_at": beginning,
                }
            )
    return company_rows, people_rows


def day_in_month(today: date, months_ago: int, how_far: float) -> date:
    """A day in an earlier month, or this one so far. `how_far` is from 0, the 1st, to 1, the last day."""
    months = today.year * 12 + today.month - 1 - months_ago
    year, month = months // 12, months % 12 + 1
    last = monthrange(year, month)[1] if months_ago else today.day
    return date(year, month, 1 + int(how_far * (last - 1)))
