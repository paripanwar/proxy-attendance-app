        return jsonify({"error": "Target must be a number."}), 400
    if not name:
        return jsonify({"error": "Please enter a subject name."}), 400
    if len(name) > 60:
        return jsonify({"error": "Subject name must be 60 characters or fewer."}), 400
    if not 0 < target <= 100:
        return jsonify({"error": "Target must be greater than 0 and at most 100."}), 400

    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO subjects (name, target) VALUES (?, ?)",
            (name, target)
        )
        row = conn.execute("SELECT * FROM subjects WHERE id = ?", (cur.lastrowid,)).fetchone()
    return jsonify({"subject": subject_dict(row)}), 201

@app.patch("/api/subjects/<int:subject_id>")
def update_subject(subject_id):
    data = request.get_json(silent=True) or {}
    allowed = {"name", "attended", "missed", "target"}
    if not any(key in data for key in allowed):
        return jsonify({"error": "No supported fields provided."}), 400

    with get_db() as conn:
        row = conn.execute("SELECT * FROM subjects WHERE id = ?", (subject_id,)).fetchone()
        if row is None:
            return jsonify({"error": "Subject not found."}), 404

        values = {
            "name": row["name"],
            "attended": row["attended"],
            "missed": row["missed"],
            "target": row["target"]
        }
        values.update({k: data[k] for k in allowed if k in data})

        values["name"] = str(values["name"]).strip()
        if not values["name"] or len(values["name"]) > 60:
            return jsonify({"error": "Subject name must contain 1–60 characters."}), 400

        try:
            values["attended"] = int(values["attended"])
            values["missed"] = int(values["missed"])
            values["target"] = float(values["target"])
        except (TypeError, ValueError):
            return jsonify({"error": "Attendance counts and target must be valid numbers."}), 400

        if values["attended"] < 0 or values["missed"] < 0:
            return jsonify({"error": "Attendance counts cannot be negative."}), 400
        if not 0 < values["target"] <= 100:
            return jsonify({"error": "Target must be greater than 0 and at most 100."}), 400

        conn.execute("""
            UPDATE subjects
            SET name = ?, attended = ?, missed = ?, target = ?
            WHERE id = ?
        """, (values["name"], values["attended"], values["missed"], values["target"], subject_id))
        updated = conn.execute("SELECT * FROM subjects WHERE id = ?", (subject_id,)).fetchone()

    return jsonify({"subject": subject_dict(updated)})

@app.delete("/api/subjects/<int:subject_id>")
def delete_subject(subject_id):
    with get_db() as conn:
        cur = conn.execute("DELETE FROM subjects WHERE id = ?", (subject_id,))
        if cur.rowcount == 0:
            return jsonify({"error": "Subject not found."}), 404
    return jsonify({"message": "Subject deleted."})

@app.post("/api/simulate")
def simulate():
    data = request.get_json(silent=True) or {}
    try:
        attended = int(data.get("attended", 0))
        missed = int(data.get("missed", 0))
        target = float(data.get("target", 75))
        future_attended = int(data.get("future_attended", 0))
        future_missed = int(data.get("future_missed", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "Please enter valid numbers."}), 400

    if min(attended, missed, future_attended, future_missed) < 0:
        return jsonify({"error": "Class counts cannot be negative."}), 400
    if not 0 < target <= 100:
        return jsonify({"error": "Target must be greater than 0 and at most 100."}), 400

    new_attended = attended + future_attended
    new_total = attended + missed + future_attended + future_missed
    percentage = round(new_attended / new_total * 100, 1) if new_total else 0
    return jsonify({
        "percentage": percentage,
        "target": target,
        "meets_target": percentage >= target,
        "attended_after": new_attended,
        "total_after": new_total
    })

@app.errorhandler(404)
def not_found(_error):
    if request.path.startswith("/api/"):
        return jsonify({"error": "Endpoint not found."}), 404
    return "Page not found", 404

init_db()

if __name__ == "__main__":
    app.run(debug=True)
