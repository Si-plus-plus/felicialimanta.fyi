const STORAGE_KEY = 'felicialimanta_read_articles';

interface ReadRecord {
	slug: string;
	/** `last-update` date the reader has already opened. Null means the original article. */
	seenUpdate: string | null;
}

interface ArticleUpdate {
	slug: string;
	lastUpdate?: string | null;
}

/**
 * Reads stored history. Older entries are plain slugs, from before updates were tracked.
 */
function loadRecords(): ReadRecord[] {
	if (typeof window === 'undefined') return [];

	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		if (!stored) return [];

		const parsed = JSON.parse(stored);
		if (!Array.isArray(parsed)) return [];

		const records: ReadRecord[] = [];
		for (const entry of parsed) {
			if (typeof entry === 'string' && entry) {
				records.push({ slug: entry, seenUpdate: null });
			} else if (entry && typeof entry.slug === 'string' && entry.slug) {
				records.push({
					slug: entry.slug,
					seenUpdate: typeof entry.seenUpdate === 'string' ? entry.seenUpdate : null
				});
			}
		}
		return records;
	} catch (e) {
		console.warn('Failed to parse read history from localStorage', e);
		return [];
	}
}

function saveRecords(records: ReadRecord[]): void {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

/**
 * Retrieves the array of read article slugs from localStorage.
 * Safe to call during SSR. Includes articles whose latest update has not been opened yet.
 */
export function getReadArticles(): string[] {
	return loadRecords().map((record) => record.slug);
}

/**
 * Drops read entries for articles that gained a `last-update` the reader has not opened.
 * Returns the slugs that are still read.
 */
export function reconcileReadArticles(articles: ArticleUpdate[]): string[] {
	if (typeof window === 'undefined') return [];

	try {
		const updates = new Map(articles.map((article) => [article.slug, article.lastUpdate ?? null]));
		const current = loadRecords();
		const kept = current.filter((record) => {
			if (!updates.has(record.slug)) return true;
			const lastUpdate = updates.get(record.slug) ?? null;
			if (!lastUpdate) return true;
			return record.seenUpdate === lastUpdate;
		});

		if (kept.length !== current.length) {
			saveRecords(kept);
		}

		return kept.map((record) => record.slug);
	} catch (e) {
		console.warn('Failed to reconcile read history in localStorage', e);
		return getReadArticles();
	}
}

/**
 * Marks a specific article slug as read by storing it in localStorage.
 * `lastUpdate` is the update the reader is looking at, so a later one can un-read it again.
 */
export function markAsRead(slug: string, lastUpdate: string | null = null): void {
	if (typeof window === 'undefined') return;

	try {
		const records = loadRecords();
		const existing = records.find((record) => record.slug === slug);
		if (existing) {
			if (existing.seenUpdate === lastUpdate) return;
			existing.seenUpdate = lastUpdate;
		} else {
			records.push({ slug, seenUpdate: lastUpdate });
		}
		saveRecords(records);
	} catch (e) {
		console.warn('Failed to save read history to localStorage', e);
	}
}
