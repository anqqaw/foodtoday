import React, { createContext, useContext, useEffect, useState } from 'react';
import { addBookmark, fetchBookmarks, removeBookmark } from '../helpers/api';
import { useToast } from './ToastContext';

interface FavoritesContextType {
  favorites: number[];
  toggleFavorite: (dinnerId: number) => void;
}

const FavoritesContext = createContext<FavoritesContextType>({
  favorites: [],
  toggleFavorite: () => { },
});

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [favorites, setFavorites] = useState<number[]>([]);
  const showToast = useToast();

  useEffect(() => {
    fetchBookmarks()
      .then(setFavorites)
      .catch((error) => console.error('Error fetching bookmarks:', error));
  }, []);

  const setFavorite = (dinnerId: number, favorite: boolean) =>
    setFavorites((prev) => {
      const others = prev.filter((id) => id !== dinnerId);
      return favorite ? [...others, dinnerId] : others;
    });

  // Update the heart right away and roll back if saving fails
  const toggleFavorite = async (dinnerId: number) => {
    const favorite = !favorites.includes(dinnerId);
    setFavorite(dinnerId, favorite);
    try {
      await (favorite ? addBookmark(dinnerId) : removeBookmark(dinnerId));
    } catch (error) {
      console.error('Error saving bookmark:', error);
      setFavorite(dinnerId, !favorite);
      showToast({ message: 'Suosikin tallennus ei onnistunut. Yritä uudelleen.' });
    }
  };

  return (
    <FavoritesContext.Provider value={{ favorites, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => useContext(FavoritesContext);
