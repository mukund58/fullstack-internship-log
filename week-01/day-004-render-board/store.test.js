import { openStore, seed } from "./store.js";
import assert from "node:assert/strict";
import { rmSync } from "node:fs";

function cleanup(file) {
	  rmSync(file, { force: true });
	  rmSync(`${file}-wal`, { force: true });
	  rmSync(`${file}-shm`, { force: true });
}

cleanup("t.db"); // delete t.db* before the run

let s = openStore("t.db"); // delete t.db* before the run

seed(s, ["Draft landing page", "Review copy", "Draft landing page"]);

assert.equal(s.move.run("In progress", 2, 1).changes, 1);
assert.equal(s.move.run("Done", 2, 1).changes, 0); // stale version
assert.throws(
	() => s.add.run(1, "Other title", "To do", "x"),
	(e) => e.errcode === 1555); // PRIMARY KEY
s.db.close(); 

s = openStore("t.db"); // reopen the file
const rows = s.all.all();
assert.equal(rows.length, 3);
assert.deepEqual(
	rows.map((r) => [r.id, r.title]),
	[
		[1, "Draft landing page"],
		[2, "Review copy"],
		[3, "Draft landing page"],
	]
);

const inProgress = rows.filter((r) => r.status === "In progress");
assert.equal(inProgress.length, 1);
assert.equal(inProgress[0].id, 2);
assert.equal(inProgress[0].version, 2);
s.db.close();

// 2. Roll back test 
cleanup("t-rollback.db");
const sRollback = openStore("t-rollback.db");

assert.throws(
	() =>  seed(sRollback, ["Draft landing page", "Review copy", ""]),
	(e) => e.errcode === 275
);

assert.equal(sRollback.all.all().length, 0); // rollback successful
sRollback.db.close();


cleanup("t.db"); 
cleanup("t-rollback.db");
