PROXY — Attendance, made clearer.
PROXY is a student-focused attendance dashboard built with Python, Flask, SQLite, HTML, CSS and JavaScript. It helps students track subject-wise attendance, estimate their attendance buffer, and test hypothetical future scenarios.
Features
- Overall attendance dashboard
- Add and delete subjects
- Set a custom attendance target for each subject
- Mark classes as attended or missed
- Calculate current attendance automatically
- Estimate how many future classes could be missed while staying at the target
- Calculate how many consecutive attended classes may be needed to recover
- "What if?" simulator that does not modify saved attendance
- SQLite persistence
- Responsive dark interface
Run locally
1. Clone the repository
git clone https://github.com/YOUR-USERNAME/proxy-attendance-app.git
cd proxy-attendance-app
2. Create and activate a virtual environment
macOS / Linux
python3 -m venv .venv
source .venv/bin/activate
Windows
py -m venv .venv
.venv\Scripts\activate
3. Install dependencies
pip install -r requirements.txt
4. Start the app
python app.py
Open http://127.0.0.1:5000 in your browser.

The SQLite database (proxy.db) is created automatically the first time the app runs.
API overview
Method	Endpoint	Purpose
GET	/api/dashboard	Get summary and all subjects
POST	/api/subjects	Create a subject
PATCH	/api/subjects/<id>	Update subject details or attendance
DELETE	/api/subjects/<id>	Delete a subject
POST	/api/simulate	Calculate a hypothetical scenario


Example: create a subject
{
  "name": "Mathematics",
  "target": 75
}
Example: update attendance
{
  "attended": 12,
  "missed": 3
}
Example: simulate a scenario
{
  "attended": 12,
  "missed": 3,
  "target": 75,
  "future_attended": 2,
  "future_missed": 1
}
Calculation notes
Attendance percentage:

attended / (attended + missed) * 100

Maximum future missed classes while staying at or above a target r:

floor(attended / r - total_classes)

Here r is expressed as a decimal, such as 0.75 for 75%.

Consecutive attended classes needed to reach a target:

ceil((r * total_classes - attended) / (1 - r))

The app assumes each class has equal weight. Actual college rules may treat labs, practicals, medical exemptions, condonation, or course components differently. Always verify eligibility with your institution.
Important before deployment
This is an educational MVP, not an official college attendance system. It currently has no user accounts or authentication. Do not deploy it with public write access to real student records. Before a public multi-user launch, add authentication, per-user data ownership, input/rate limits, CSRF protection where appropriate, production configuration, restricted CORS origins, HTTPS, and managed database backups.
Roadmap ideas
- Attendance calendar and individual class history
- Edit/undo attendance entries
- Import timetable
- Multiple semesters
- User accounts and cloud sync
- Export attendance report
License
MIT — see LICENSE.
