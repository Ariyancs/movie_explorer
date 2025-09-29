const OMDb_API_KEY = "41cd3630";
const BASE_URL = "https://www.omdbapi.com/";

const movieInput = document.getElementById('movie-input');
const searchButton = document.getElementById('search-button');
const movieResults = document.getElementById('movie-results');
const favoritesList = document.getElementById('favorites-list');
const loadingSpinner = document.getElementById('loading-spinner');

function toggleLoading(isLoading) {
    if (isLoading) {
        movieResults.innerHTML = '';
        loadingSpinner.classList.remove('hidden');
    } else {
        loadingSpinner.classList.add('hidden');
    }
}

function displayError(message) {
    movieResults.innerHTML = `<p class="error" style="color: red;">Error: ${message}</p>`;
}

function getFavorites() {
    const favoritesJSON = localStorage.getItem('movieFavorites');
    return favoritesJSON ? JSON.parse(favoritesJSON) : [];
}

function saveFavorites(favoritesArray) {
    localStorage.setItem('movieFavorites', JSON.stringify(favoritesArray));
    displayFavoritesList();
}

function handleFavorites(event) {
    const movieID = event.target.dataset.id;
    let favorites = getFavorites();

    if (favorites.includes(movieID)) {
        favorites = favorites.filter(id => id !== movieID);
        event.target.textContent = 'Add Favorite';
    } else {
        favorites.push(movieID);
        event.target.textContent = 'Unfavorite';
    }

    saveFavorites(favorites);
}

async function fetchMovieDetails(imdbID) {
    const url = `${BASE_URL}?i=${imdbID}&apikey=${OMDb_API_KEY}`;
    const response = await fetch(url);
    const data = await response.json();
    return data;
}

function displayResults(movies) {
    movieResults.innerHTML = '';
    const favorites = getFavorites();

    movies.forEach(movie => {
        if (movie.Poster === 'N/A') return; 

        const isFavorite = favorites.includes(movie.imdbID);
        const favButtonText = isFavorite ? 'Unfavorite' : 'Add Favorite';
        
        const card = document.createElement('div');
        card.className = 'movie-card';
        card.innerHTML = `
            <img src="${movie.Poster}" alt="${movie.Title} Poster">
            <h4>${movie.Title} (${movie.Year})</h4>
            <button 
                class="favorite-btn" 
                data-id="${movie.imdbID}"
                data-title="${movie.Title}"
            >
                ${favButtonText}
            </button>
        `;
        movieResults.appendChild(card);
    });

    document.querySelectorAll('#movie-results .favorite-btn').forEach(button => {
        button.addEventListener('click', handleFavorites);
    });
}

async function displayFavoritesList() {
    favoritesList.innerHTML = '<p>Loading favorites...</p>';
    const favorites = getFavorites();

    if (favorites.length === 0) {
        favoritesList.innerHTML = '<p>No favorites saved yet.</p>';
        return;
    }

    const movieDetailsPromises = favorites.map(id => fetchMovieDetails(id));
    const details = await Promise.all(movieDetailsPromises);

    favoritesList.innerHTML = '';

    details.forEach(movie => {
        if (movie && movie.Response === "True") {
            const card = document.createElement('div');
            card.className = 'movie-card favorite-card'; 
            card.innerHTML = `
                <img src="${movie.Poster}" alt="${movie.Title} Poster">
                <h4>${movie.Title} (${movie.Year})</h4>
                <p>Rating: ${movie.imdbRating}</p>
                <button 
                    class="favorite-btn" 
                    data-id="${movie.imdbID}"
                    data-title="${movie.Title}"
                >
                    Unfavorite
                </button>
            `;
            favoritesList.appendChild(card);

            card.querySelector('.favorite-btn').addEventListener('click', handleFavorites);
        }
    });
}

async function searchMovies(title) {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
        displayError("Please enter a movie title.");
        return;
    }

    const url = `${BASE_URL}?s=${trimmedTitle}&type=movie&apikey=${OMDb_API_KEY}`;
    
    toggleLoading(true); 

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.Response === "True") {
            displayResults(data.Search);
        } else {
            displayError(data.Error || "No movies found with that title.");
        }
    } catch (error) {
        displayError(`Network error: Could not fetch data. ${error.message}`);
    } finally {
        toggleLoading(false);
    }
}

searchButton.addEventListener('click', () => {
    searchMovies(movieInput.value);
});

movieInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        event.preventDefault();
        searchButton.click();
    }
});

document.addEventListener('DOMContentLoaded', displayFavoritesList);
