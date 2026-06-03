import { describe, expect, it } from "vitest";
import { MovieCsvRepository } from "../js/csvService.js";

describe("MovieCsvRepository", () => {
  const csvText = `id,title,genres,original_language,overview,poster_path
1,The Ring,Horror-Mystery,en,A journalist investigates a cursed videotape,/ring.jpg
2,Toy Story,Animation-Adventure,en,Toys come to life,/toy-story.jpg
3,Amelie,Romance-Comedy,fr,"A shy waitress changes lives, quietly",/amelie.jpg`;

  it("should parse movie genres from the CSV dataset", () => {
    const movies = MovieCsvRepository.parseCsvToMovies(csvText);

    expect(movies).toHaveLength(3);
    expect(movies[0].genres).toEqual(["Horror", "Mystery"]);
  });

  it("should return movies with the selected genre tag", () => {
    const movies = MovieCsvRepository.parseCsvToMovies(csvText);
    const result = MovieCsvRepository.filterMoviesByTags(movies, ["horror"]);

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("The Ring");
  });

  it("should search by multiple genre tags using OR logic", () => {
    const movies = MovieCsvRepository.parseCsvToMovies(csvText);
    const result = MovieCsvRepository.filterMoviesByTags(movies, [
      "animation",
      "romance"
    ]);

    expect(result.map((movie) => movie.title)).toEqual([
      "Toy Story",
      "Amelie"
    ]);
  });

  it("should return all movies when no genre tag is provided", () => {
    const movies = MovieCsvRepository.parseCsvToMovies(csvText);
    const result = MovieCsvRepository.filterMoviesByTags(movies, []);

    expect(result).toHaveLength(3);
  });

  it("should return only the requested movie page", () => {
    const movies = Array.from({ length: 65 }, (_, index) => ({
      id: String(index + 1),
      title: `Movie ${index + 1}`,
      genres: ["Drama"],
      tags: ["Drama"]
    }));

    const result = MovieCsvRepository.getMoviePage(movies, 3, 20);

    expect(result.items).toHaveLength(20);
    expect(result.items[0].title).toBe("Movie 41");
    expect(result.currentPage).toBe(3);
    expect(result.totalPages).toBe(4);
    expect(result.hasPreviousPage).toBe(true);
    expect(result.hasNextPage).toBe(true);
  });

  it("should clamp invalid page values to an available page", () => {
    const movies = Array.from({ length: 25 }, (_, index) => ({
      id: String(index + 1),
      title: `Movie ${index + 1}`,
      genres: ["Comedy"],
      tags: ["Comedy"]
    }));

    const firstPage = MovieCsvRepository.getMoviePage(movies, -3, 20);
    const lastPage = MovieCsvRepository.getMoviePage(movies, 99, 20);

    expect(firstPage.currentPage).toBe(1);
    expect(firstPage.items[0].title).toBe("Movie 1");
    expect(lastPage.currentPage).toBe(2);
    expect(lastPage.items[0].title).toBe("Movie 21");
  });
});
