interface Film {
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
  category_id: string | null;
  categories?: {
    name: string;
  };
}

interface FilterState {
  categories: string[];
  ratings: string[];
  priceRange: [number, number];
  sortBy: string;
}

export function applyFiltersToFilms(films: Film[], filters: FilterState): Film[] {
  let filteredFilms = [...films];

  // Filter by categories
  if (filters.categories.length > 0) {
    filteredFilms = filteredFilms.filter(film => 
      film.category_id && filters.categories.includes(film.category_id)
    );
  }

  // Filter by ratings
  if (filters.ratings.length > 0) {
    filteredFilms = filteredFilms.filter(film => 
      film.rating && filters.ratings.includes(film.rating)
    );
  }

  // Filter by price range
  filteredFilms = filteredFilms.filter(film => 
    film.price >= filters.priceRange[0] && film.price <= filters.priceRange[1]
  );

  // Apply sorting
  if (filters.sortBy) {
    filteredFilms = sortFilms(filteredFilms, filters.sortBy);
  }

  return filteredFilms;
}

export function sortFilms(films: Film[], sortBy: string): Film[] {
  const sorted = [...films];

  switch (sortBy) {
    case 'title_asc':
      return sorted.sort((a, b) => a.title.localeCompare(b.title));
    
    case 'title_desc':
      return sorted.sort((a, b) => b.title.localeCompare(a.title));
    
    case 'price_asc':
      return sorted.sort((a, b) => a.price - b.price);
    
    case 'price_desc':
      return sorted.sort((a, b) => b.price - a.price);
    
    case 'release_date_desc':
      return sorted.sort((a, b) => {
        const dateA = new Date(a.release_date).getTime();
        const dateB = new Date(b.release_date).getTime();
        return dateB - dateA;
      });
    
    case 'release_date_asc':
      return sorted.sort((a, b) => {
        const dateA = new Date(a.release_date).getTime();
        const dateB = new Date(b.release_date).getTime();
        return dateA - dateB;
      });
    
    default:
      return sorted;
  }
}

export function getFilterCount(filters: FilterState): number {
  let count = 0;
  
  if (filters.categories.length > 0) count++;
  if (filters.ratings.length > 0) count++;
  if (filters.sortBy) count++;
  // Don't count price range as it always has a value
  
  return count;
}
