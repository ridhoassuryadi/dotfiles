/**
 * Welcome header: braille pixel-art on the left, time-based greeting on the right.
 *
 * Replaces the built-in startup header (logo + keybinding hints).
 * The art is decoded to a dot matrix and rescaled to whatever the terminal can
 * actually show, so it never gets cut off on short terminals.
 *
 * /builtin-header restores the default header for this session.
 */

import type { ExtensionAPI, Theme } from "@earendil-works/pi-coding-agent";
import { VERSION } from "@earendil-works/pi-coding-agent";
import { homedir } from "node:os";

/** Name used in the greeting line. */
const GREETING_NAME = "re://do";

/** Color of the art: any theme color name ("accent", "text", "muted", ...). */
const ART_COLOR = "accent";

const HINTS = ["/ commands", "! bash", "esc interrupt", "ctrl+c clear/exit"];

/** Rows kept free for the editor, footer, and a few chat lines. */
const RESERVED_ROWS = 14;

const ART: string[] = [
	"⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⣶⣦⡄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣤⣤⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⠀⠀⠀⢠⣿⣿⣿⣿⡄⠀⠀⠀⠀⠀⠀⠀⠀⢀⣾⣿⣿⣿⡄⠀⠀⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⠀⠀⢠⣿⣿⣿⣿⣿⣷⡀⠀⠀⠀⠀⠀⠀⠠⣾⣿⣿⣿⣿⣿⡀⠀⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⠀⢀⣿⣿⣿⣿⣿⣿⣿⣧⠀⠀⠀⠀⠀⠀⢸⣿⣿⣿⣿⣿⣿⣧⠀⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⠀⣼⣿⣿⣿⣿⣿⣿⣿⣿⡇⠀⠀⠀⠀⢠⣿⣿⣿⣿⣿⣿⣿⣿⡆⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⢠⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡀⠀⠀⠀⣸⣿⣿⣿⣿⣿⣿⣿⣿⣧⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⣼⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣧⣤⣤⣴⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⢀⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⢸⣿⣿⣿⣿⣿⣿⣿⡿⠿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠈⣿⣿⣿⣿⣿⠋⠁⠀⠀⠈⠹⣿⣿⣿⣿⣿⡿⠋⠀⠀⠈⠻⣿⣿⣿⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⣿⣿⣿⣿⠃⠀⠀⠀⣴⣶⡄⢹⣿⣿⣿⣿⠃⢰⣶⡄⠀⠀⣿⣿⣿⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⣿⣿⣿⣿⡆⠀⠀⠀⠹⠿⠁⣸⣿⣿⣿⣿⡀⠘⡿⠃⠀⢀⣿⣿⣿⡆⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣶⣿⣿⣯⣹⣿⣷⣤⣾⣿⣿⣿⣿⣿⣿⣃⣀⣀⣀⣀⠀",
	"⠀⠾⠿⠟⠛⠻⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡿⠛⠋⠉⠉⠋⠀",
	"⠠⣤⣤⣶⡶⠿⠛⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡿⠛⠛⠛⠛⠷⣶⡄",
	"⠀⠀⠉⢀⣠⣶⠾⠟⠉⠻⢿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠟⠛⠛⠳⢶⣦⣄⡀⠀⠀",
	"⠀⠀⠀⠟⠋⠁⠀⠀⠀⠀⠀⣼⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡏⠁⠀⠀⠀⠀⠀⠀⠀⠉⠁⠀⠀",
	"⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢰⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⠀⠀⠀⢀⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⠀⠀⢀⣾⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⠀⢀⣾⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⢀⣾⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⠀⣼⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡄⠀⠀⠀⠀⠀⠀⠀⠀⠀",
	"⠀⠀⠀⠀⣸⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀",
];

/** Bit of each braille dot inside a cell: [x][y] for x in 0..1, y in 0..3. */
const DOT_BITS = [
	[0x01, 0x02, 0x04, 0x40],
	[0x08, 0x10, 0x20, 0x80],
];

interface Bitmap {
	width: number;
	height: number;
	/** Row-major, one boolean per dot. */
	dots: boolean[];
}

/** Braille characters are 2 dots wide and 4 dots tall; decode the art into dots. */
function decodeBraille(lines: string[]): Bitmap {
	const cols = Math.max(...lines.map((line) => [...line].length));
	const width = cols * 2;
	const height = lines.length * 4;
	const dots = new Array<boolean>(width * height).fill(false);

	lines.forEach((line, row) => {
		[...line].forEach((char, col) => {
			const code = char.codePointAt(0) ?? 0;
			if (code < 0x2800 || code > 0x28ff) return;
			const bits = code - 0x2800;
			for (let x = 0; x < 2; x++) {
				for (let y = 0; y < 4; y++) {
					if (bits & DOT_BITS[x][y]) {
						dots[(row * 4 + y) * width + (col * 2 + x)] = true;
					}
				}
			}
		});
	});

	return { width, height, dots };
}

/** Rescale a bitmap with max-pooling, so thin strokes survive shrinking. */
function rescale(source: Bitmap, width: number, height: number): Bitmap {
	const dots = new Array<boolean>(width * height).fill(false);
	for (let y = 0; y < height; y++) {
		const y0 = Math.floor((y * source.height) / height);
		const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * source.height) / height));
		for (let x = 0; x < width; x++) {
			const x0 = Math.floor((x * source.width) / width);
			const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * source.width) / width));
			let lit = false;
			for (let sy = y0; sy < y1 && !lit; sy++) {
				for (let sx = x0; sx < x1; sx++) {
					if (source.dots[sy * source.width + sx]) {
						lit = true;
						break;
					}
				}
			}
			dots[y * width + x] = lit;
		}
	}
	return { width, height, dots };
}

/** Encode a dot bitmap back into braille characters. */
function encodeBraille(bitmap: Bitmap): string[] {
	const cols = Math.ceil(bitmap.width / 2);
	const rows = Math.ceil(bitmap.height / 4);
	const lines: string[] = [];

	for (let row = 0; row < rows; row++) {
		let line = "";
		for (let col = 0; col < cols; col++) {
			let bits = 0;
			for (let x = 0; x < 2; x++) {
				for (let y = 0; y < 4; y++) {
					const sx = col * 2 + x;
					const sy = row * 4 + y;
					if (sx < bitmap.width && sy < bitmap.height && bitmap.dots[sy * bitmap.width + sx]) {
						bits |= DOT_BITS[x][y];
					}
				}
			}
			line += String.fromCodePoint(0x2800 + bits);
		}
		lines.push(line);
	}

	return lines;
}

const ART_BITMAP = decodeBraille(ART);

/** Fit the art into the rows and columns the header actually has. */
function artLines(maxRows: number, maxCols: number): string[] {
	const dotRows = maxRows * 4;
	const dotCols = maxCols * 2;
	const scale = Math.min(1, dotRows / ART_BITMAP.height, dotCols / ART_BITMAP.width);
	if (scale >= 1) return ART;
	const height = Math.max(4, Math.floor((ART_BITMAP.height * scale) / 4) * 4);
	const width = Math.max(2, Math.floor((ART_BITMAP.width * scale) / 2) * 2);
	return encodeBraille(rescale(ART_BITMAP, width, height));
}

function greeting(now: Date): string {
	const hour = now.getHours();
	if (hour < 4) return "selamat malam";
	if (hour < 11) return "selamat pagi";
	if (hour < 15) return "selamat siang";
	if (hour < 19) return "selamat sore";
	return "selamat malam";
}

function shortenPath(path: string): string {
	const home = homedir();
	return home && path.startsWith(home) ? `~${path.slice(home.length)}` : path;
}

function infoLines(theme: Theme): string[] {
	return [
		theme.fg("text", theme.bold(`${greeting(new Date())}, ${GREETING_NAME}`)),
		theme.fg("muted", shortenPath(process.cwd())),
		theme.fg("dim", `pi v${VERSION}`),
		"",
		theme.fg("dim", HINTS.join("  ·  ")),
	];
}

export default function (pi: ExtensionAPI) {
	pi.on("session_start", async (_event, ctx) => {
		if (ctx.mode !== "tui") return;

		ctx.ui.setHeader((_tui, theme: Theme) => ({
			render(width: number): string[] {
				const info = infoLines(theme);
				const terminalRows = process.stdout.rows ?? 24;
				const maxRows = Math.max(6, Math.min(ART.length, terminalRows - RESERVED_ROWS));
				const infoWidth = Math.max(...info.map((line) => [...stripAnsi(line)].length));
				const gap = "  ";

				// Side by side when both fit; otherwise the art goes above the text.
				const sideBySide = width >= ART_BITMAP.width / 2 + gap.length + infoWidth;
				const maxCols = sideBySide ? width - gap.length - infoWidth : width;

				if (maxCols < 8 || maxRows < 6) return info;

				const art = artLines(maxRows, maxCols).map((line) => theme.fg(ART_COLOR, line));

				if (!sideBySide) return [...art, "", ...info];

				const rows = Math.max(art.length, info.length);
				const lines: string[] = [];
				for (let index = 0; index < rows; index++) {
					const left = art[index];
					const right = info[index];
					if (left && right) lines.push(left + gap + right);
					else if (left) lines.push(left);
					else lines.push(gap + right);
				}
				return lines;
			},
			invalidate() {},
		}));
	});

	pi.registerCommand("builtin-header", {
		description: "Restore the built-in startup header",
		handler: async (_args, ctx) => {
			ctx.ui.setHeader(undefined);
			ctx.ui.notify("Built-in header restored", "info");
		},
	});
}

/** Length of a string without ANSI escapes. */
function stripAnsi(text: string): string {
	return text.replace(/\x1b\[[0-9;?]*[a-zA-Z]/g, "");
}
