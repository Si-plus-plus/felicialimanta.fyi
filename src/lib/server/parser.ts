import fs from 'fs';
import path from 'path';
import { marked, Renderer, type Tokens } from 'marked';
import {
	estimateReadingMinutes,
	isReadingLengthTag,
	readingLengthTag,
	type ReadingLengthTag
} from '../readingLength.ts';

const articleRenderer = new Renderer();
const renderImage = articleRenderer.image;
articleRenderer.image = function (token: Tokens.Image) {
	const html = renderImage.call(this, token);
	const tokens = token.tokens ?? [];
	if (!tokens.some((part) => part.type !== 'text')) return html;

	const captionHtml = this.parser.parseInline(tokens);
	return html.replace(/>$/, ` data-caption="${encodeURIComponent(captionHtml)}">`);
};

const ARTICLES_DIR = path.resolve('articles');
const PINNED_FILE = path.join(ARTICLES_DIR, 'pinned.json');

/**
 * A quote line that carries text. A bare `>` still separates paragraphs.
 */
function isQuoteContentLine(line: string): boolean {
	return /^[ \t]*>[ \t]*\S/.test(line);
}

/**
 * Markdown turns a single newline inside a paragraph into a space.
 * Quote lines are one line of the quote each, so keep that break.
 * A blank quote line still starts a new paragraph.
 */
function preserveBlockquoteLineBreaks(markdown: string): string {
	const lines = markdown.split('\n');
	return lines
		.map((line, index) => {
			if (!isQuoteContentLine(line)) return line;
			const next = lines[index + 1];
			if (!next || !isQuoteContentLine(next)) return line;
			if (/\\$/.test(line) || / {2}$/.test(line)) return line;
			return line.replace(/[ \t]+$/, '') + '  ';
		})
		.join('\n');
}

/**
 * Full parsed article model.
 */
export interface Article {
	directoryName: string;
	slug: string;
	date: string; // ISO format: YYYY-MM-DD
	title: string;
	description: string;
	tags: string[];
	readingMinutes: number;
	readingLength: ReadingLengthTag;
	pinned: boolean;
	/** Newest `last-update` from frontmatter, when it is after the publish date. */
	lastUpdate: string | null;
	previous: string[];
	html: string;
	searchText: string;
}

/**
 * Summary link for an article in a series.
 */
export interface ArticleLink {
	slug: string;
	title: string;
	date: string;
}

/**
 * Series navigation links for an article.
 */
export interface ArticleNavigation {
	previous: ArticleLink[];
	next: ArticleLink[];
}

/**
 * Parsed article directory metadata.
 */
export interface ArticleInfo {
	directoryName: string;
	slug: string;
	date: string; // ISO format: YYYY-MM-DD
}

/**
 * Parses a directory name in YYYYMMDD_slug format.
 */
export function parseDirectoryName(dirName: string): { date: string; slug: string } | null {
	const match = dirName.match(/^(\d{4})(\d{2})(\d{2})_(.+)$/);
	if (!match) return null;
	const [_, year, month, day, slug] = match;
	return {
		date: `${year}-${month}-${day}`,
		slug
	};
}

/**
 * Extracts plain text content and asset metadata (image sources, alt text, link hrefs) from HTML for search indexing.
 * Strips out all raw HTML tags to prevent code decorators from being searchable.
 */
export function generateSearchText(html: string): string {
	return html
		.replace(/<img[^>]*?src=["']([^"']+)["'][^>]*?alt=["']([^"']*)["'][^>]*?>/gi, ' $1 $2 ')
		.replace(/<img[^>]*?alt=["']([^"']*)["'][^>]*?src=["']([^"']+)["'][^>]*?>/gi, ' $1 $2 ')
		.replace(/<img[^>]*?src=["']([^"']+)["'][^>]*?>/gi, ' $1 ')
		.replace(/<a[^>]*?href=["']([^"']+)["'][^>]*?>/gi, ' $1 ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/**
 * Returns a list of directory names inside the root articles/ directory.
 */
export function getArticleDirectories(): string[] {
	if (!fs.existsSync(ARTICLES_DIR)) {
		fs.mkdirSync(ARTICLES_DIR, { recursive: true });
	}
	return fs.readdirSync(ARTICLES_DIR).filter((file) => {
		if (file.startsWith('.')) return false;
		const fullPath = path.join(ARTICLES_DIR, file);
		return fs.statSync(fullPath).isDirectory();
	});
}

/**
 * Reads all article directories and parses them into slugs and dates.
 */
export function getParsedDirectories(): ArticleInfo[] {
	const dirs = getArticleDirectories();
	const parsed: ArticleInfo[] = [];
	for (const dir of dirs) {
		const info = parseDirectoryName(dir);
		if (info) {
			parsed.push({
				directoryName: dir,
				slug: info.slug,
				date: info.date
			});
		}
	}
	return parsed;
}

/**
 * Turns `YYYYMMDD` or `YYYY-MM-DD` into an ISO date.
 * Rejects values that are not a real calendar day.
 */
function parseFrontmatterDate(raw: string, field: string): string {
	const trimmed = raw.trim().replace(/^['"]|['"]$/g, '');
	const match = trimmed.match(/^(\d{4})-?(\d{2})-?(\d{2})$/);
	if (!match) {
		throw new Error(`Invalid "${field}" date "${trimmed}". Expected YYYYMMDD or YYYY-MM-DD.`);
	}

	const [, year, month, day] = match;
	const iso = `${year}-${month}-${day}`;
	const parsed = new Date(`${iso}T00:00:00Z`);
	if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso) {
		throw new Error(`Invalid "${field}" date "${trimmed}".`);
	}
	return iso;
}

/**
 * Reads `last-update` as one date or a list of dates.
 * The newest date is kept, and only when it is after the publish date.
 */
function parseLastUpdate(yamlStr: string, published: string): string | null {
	const arrayMatch = yamlStr.match(/^last-update:\s*\[(.*?)\]/m);
	const singleMatch = yamlStr.match(/^last-update:\s*(\S.*?)\s*$/m);

	let rawDates: string[] = [];
	if (arrayMatch) {
		rawDates = arrayMatch[1]
			.split(',')
			.map((part) => part.trim())
			.filter(Boolean);
	} else if (singleMatch) {
		rawDates = [singleMatch[1]];
	} else {
		return null;
	}

	if (rawDates.length === 0) return null;

	const dates = rawDates.map((raw) => parseFrontmatterDate(raw, 'last-update'));
	const latest = dates.sort((a, b) => a.localeCompare(b)).at(-1)!;
	if (latest < published) {
		throw new Error(
			`Invalid "last-update" date "${latest}". It is earlier than the publish date ${published}.`
		);
	}
	return latest === published ? null : latest;
}

/**
 * Reads and parses an article.md file inside the given article directory.
 */
export function parseArticleFile(dirName: string): Article {
	const info = parseDirectoryName(dirName);
	if (!info) {
		throw new Error(`Invalid article directory name format: "${dirName}". Expected YYYYMMDD_slug.`);
	}

	const filePath = path.join(ARTICLES_DIR, dirName, 'article.md');
	if (!fs.existsSync(filePath)) {
		throw new Error(`Missing article.md in directory: "${dirName}".`);
	}

	// Auto-copy assets (images, etc) to the public static directory
	const srcDir = path.join(ARTICLES_DIR, dirName);
	const destDir = path.resolve('static', 'articles', info.slug);
	if (!fs.existsSync(destDir)) {
		fs.mkdirSync(destDir, { recursive: true });
	}
	const files = fs.readdirSync(srcDir);
	for (const file of files) {
		if (file !== 'article.md') {
			const srcFile = path.join(srcDir, file);
			const destFile = path.join(destDir, file);
			if (fs.statSync(srcFile).isFile()) {
				fs.copyFileSync(srcFile, destFile);
			}
		}
	}

	const content = fs.readFileSync(filePath, 'utf-8');

	// Parse frontmatter block delimited by ---
	const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
	if (!match) {
		throw new Error(`Invalid frontmatter format in: "${dirName}/article.md". Expected leading and trailing "---" blocks.`);
	}

	const [_, yamlStr, markdownBody] = match;

	const titleMatch = yamlStr.match(/^title:\s*"([^"]+)"/m) || yamlStr.match(/^title:\s*'([^']+)'/m) || yamlStr.match(/^title:\s*([^\r\n]+)/m);
	const descMatch = yamlStr.match(/^description:\s*"([^"]+)"/m) || yamlStr.match(/^description:\s*'([^']+)'/m) || yamlStr.match(/^description:\s*([^\r\n]+)/m);
	const tagsMatch = yamlStr.match(/^tags:\s*\[(.*?)\]/m);

	const title = titleMatch ? titleMatch[1].trim() : '';
	const description = descMatch ? descMatch[1].trim() : '';

	const lastUpdate = parseLastUpdate(yamlStr, info.date);

	let tags: string[] = [];
	if (tagsMatch && tagsMatch[1]) {
		tags = tagsMatch[1]
			.split(',')
			.map(t => t.trim().replace(/^['"]|['"]$/g, ''))
			.filter(Boolean);
	}

	// Length is estimated from the body and kept off the category tags.
	// A hand-written length label is dropped so the estimate always wins.
	tags = tags.filter((tag) => !isReadingLengthTag(tag));
	const readingMinutes = estimateReadingMinutes(markdownBody);
	const readingLength = readingLengthTag(readingMinutes);

	let previous: string[] = [];
	const prevArrayMatch = yamlStr.match(/^previous:\s*\[(.*?)\]/m);
	if (prevArrayMatch && prevArrayMatch[1]) {
		previous = prevArrayMatch[1]
			.split(',')
			.map(p => p.trim().replace(/^['"]|['"]$/g, ''))
			.filter(Boolean);
	} else {
		const prevSingleMatch = yamlStr.match(/^previous:\s*["']?([^"\r\n]+)["']?/m);
		if (prevSingleMatch && prevSingleMatch[1].trim()) {
			previous = [prevSingleMatch[1].trim().replace(/^['"]|['"]$/g, '')];
		}
	}

	if (!title) {
		throw new Error(`Missing "title" in frontmatter of: "${dirName}/article.md".`);
	}
	if (!description) {
		throw new Error(`Missing "description" in frontmatter of: "${dirName}/article.md".`);
	}

	// Render Markdown to HTML
	let html = marked.parse(preserveBlockquoteLineBreaks(markdownBody), { renderer: articleRenderer }) as string;

	// Fix relative image paths and wrap all images in figures with captions
	html = html.replace(
		/<img\s+([^>]*?)src=["']([^"']+)["']([^>]*?)>/gi,
		(match, beforeSrc, src, afterSrc) => {
			let finalSrc = src;
			if (!src.startsWith('http') && !src.startsWith('/')) {
				finalSrc = `/articles/${info.slug}/${src}`;
			}
			
			// Detect custom sizing syntax like image.jpg#50
			let customStyle = '';
			const sizeMatch = finalSrc.match(/#(\d+)$/);
			if (sizeMatch) {
				customStyle = ` style="width: ${sizeMatch[1]}%;"`;
				finalSrc = finalSrc.replace(/#\d+$/, '');
			}
			
			const altMatch = match.match(/alt=["']([^"']*)["']/i);
			const altText = altMatch && altMatch[1] ? altMatch[1] : '';
			const captionDataMatch = match.match(/data-caption=["']([^"']*)["']/i);
			const captionHtml = captionDataMatch ? decodeURIComponent(captionDataMatch[1]) : '';
			const stripCaptionData = (value: string) => value.replace(/\s*data-caption=["'][^"']*["']/gi, '');
			const cleanedBefore = stripCaptionData(beforeSrc);
			const cleanedAfter = stripCaptionData(afterSrc);
			const caption = captionHtml || altText;
			
			return `<figure class="article-image">
				<img ${cleanedBefore}src="${finalSrc}"${cleanedAfter}${customStyle}>
				${caption ? `<figcaption>${caption}</figcaption>` : ''}
			</figure>`;
		}
	);

	const searchText = generateSearchText(html);

	return {
		directoryName: dirName,
		slug: info.slug,
		date: info.date,
		title,
		description,
		tags,
		readingMinutes,
		readingLength,
		pinned: false,
		lastUpdate,
		previous,
		html,
		searchText
	};
}

/**
 * Reads the list of pinned article slugs from articles/pinned.json.
 */
function readPinnedSlugs(): string[] {
	if (!fs.existsSync(PINNED_FILE)) {
		return [];
	}

	let parsed: unknown;
	try {
		parsed = JSON.parse(fs.readFileSync(PINNED_FILE, 'utf-8'));
	} catch (err: any) {
		throw new Error(`[Article Validation Error] Invalid JSON in articles/pinned.json: ${err.message}`);
	}

	if (!Array.isArray(parsed) || parsed.some((item) => typeof item !== 'string' || !item.trim())) {
		throw new Error('[Article Validation Error] articles/pinned.json must be a JSON array of article slug strings.');
	}

	return parsed.map((slug) => slug.trim());
}

/**
 * Validates all articles under the articles/ directory.
 * Throws an error if there are duplicates, invalid formats, or missing files.
 * Returns the list of parsed articles.
 */
export function validateArticles(): Article[] {
	const dirs = getArticleDirectories();
	const articles: Article[] = [];
	const slugsMap = new Map<string, string>(); // slug -> directoryName
	const titlesMap = new Map<string, string>(); // title (lowercase) -> directoryName

	for (const dir of dirs) {
		let article: Article;
		try {
			article = parseArticleFile(dir);
		} catch (err: any) {
			throw new Error(`[Article Validation Error] In directory "${dir}": ${err.message}`);
		}

		// Check for duplicate slugs
		if (slugsMap.has(article.slug)) {
			const conflictingDir = slugsMap.get(article.slug)!;
			throw new Error(
				`[Article Validation Error] Duplicate slug "${article.slug}" detected.\n` +
				`Conflicting directories:\n` +
				`- articles/${conflictingDir}\n` +
				`- articles/${dir}`
			);
		}
		slugsMap.set(article.slug, dir);

		// Check for duplicate titles
		const lowerTitle = article.title.toLowerCase();
		if (titlesMap.has(lowerTitle)) {
			const conflictingDir = titlesMap.get(lowerTitle)!;
			throw new Error(
				`[Article Validation Error] Duplicate title "${article.title}" detected.\n` +
				`Conflicting directories:\n` +
				`- articles/${conflictingDir}\n` +
				`- articles/${dir}`
			);
		}
		titlesMap.set(lowerTitle, dir);

		articles.push(article);
	}

	// Validate that all referenced previous article slugs exist
	for (const article of articles) {
		for (const prevSlug of article.previous) {
			if (!slugsMap.has(prevSlug)) {
				throw new Error(
					`[Article Validation Error] In directory "${article.directoryName}": referenced previous article slug "${prevSlug}" was not found.`
				);
			}
		}
	}

	// Validate and apply pinned status from articles/pinned.json
	const pinnedSlugs = readPinnedSlugs();
	for (const pinnedSlug of pinnedSlugs) {
		if (!slugsMap.has(pinnedSlug)) {
			throw new Error(
				`[Article Validation Error] Pinned article slug "${pinnedSlug}" in articles/pinned.json was not found.`
			);
		}
	}
	const pinnedSet = new Set(pinnedSlugs);
	for (const article of articles) {
		article.pinned = pinnedSet.has(article.slug);
	}

	return articles;
}

/**
 * Gets all validated articles. Pinned articles stay at the top (newest pinned first);
 * unpinned articles follow, sorted by date descending.
 */
export function getArticles(): Article[] {
	const articles = validateArticles();
	return articles.sort((a, b) => {
		if (a.pinned !== b.pinned) {
			return a.pinned ? -1 : 1;
		}
		return b.date.localeCompare(a.date);
	});
}

/**
 * Gets a single validated article by its URL slug.
 * Returns undefined if no matching article is found.
 */
export function getArticleBySlug(slug: string): Article | undefined {
	const articles = validateArticles();
	return articles.find((article) => article.slug === slug);
}

/**
 * Gets previous and next (referencing) article links for series navigation.
 */
export function getArticleNavigation(slug: string): ArticleNavigation {
	const articles = validateArticles();
	const current = articles.find((article) => article.slug === slug);
	if (!current) {
		return { previous: [], next: [] };
	}

	// 1. Previous articles explicitly listed in the frontmatter, preserving order
	const previous: ArticleLink[] = [];
	for (const prevSlug of current.previous) {
		const target = articles.find((article) => article.slug === prevSlug);
		if (target) {
			previous.push({
				slug: target.slug,
				title: target.title,
				date: target.date
			});
		}
	}

	// 2. Newer articles that reference this article in their "previous" list
	// Sorted by publication date ascending so follow-ups appear in chronological order
	const next: ArticleLink[] = articles
		.filter((article) => article.previous.includes(slug))
		.sort((a, b) => a.date.localeCompare(b.date))
		.map((article) => ({
			slug: article.slug,
			title: article.title,
			date: article.date
		}));

	return { previous, next };
}






