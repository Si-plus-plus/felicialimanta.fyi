import { getArticles } from '#lib/server/parser.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => {
	const articles = getArticles();
	return {
		articles: articles.map((art) => ({
			slug: art.slug,
			date: art.date,
			title: art.title,
			description: art.description,
			tags: art.tags,
			readingMinutes: art.readingMinutes,
			readingLength: art.readingLength,
			pinned: art.pinned,
			lastUpdate: art.lastUpdate,
			searchText: art.searchText
		}))
	};
};
