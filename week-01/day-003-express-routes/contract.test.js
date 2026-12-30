import test from "node:test";
import assert from "node:assert/strict";
import { tasks, moveTask } from "./contract.js";

test("only the chosen ID moves after a reverse", () => {
	const next = moveTask([...tasks].reverse(), 3, "Done");
	assert.equal(next.find((t) => t.id === 3).status, "Done");
	assert.equal(next.find((t) => t.id === 1).status, "To do");
});
