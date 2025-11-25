export interface Film {
    id: string;
    title: string;
    description: string | null;
    duration: number;
    price: number;
    image_url: string | null;
    rating: string | null;
    status: string;
    release_date: string;
    end_date: string | null;
    average_rating?: number;
    total_reviews?: number;
    category_id?: string | null;
    categories?: {
        name: string;
    };
    is_active?: boolean;
}

export type TabType = 'now-showing' | 'upcoming';

export interface FilterState {
    categories: string[];
    ratings: string[];
    priceRange: [number, number];
    sortBy: string;
}
