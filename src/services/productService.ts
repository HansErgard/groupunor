import { collection, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Product } from '../types';
import { handleFirestoreError, OperationType } from '../utils/errorHandlers';

const PRODUCTS_COLLECTION = 'products';

export const getProducts = async (): Promise<Product[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, PRODUCTS_COLLECTION));
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...(doc.data() as Omit<Product, 'id'>)
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PRODUCTS_COLLECTION);
    return [];
  }
};

export const seedProducts = async () => {
  const initialProducts: Omit<Product, 'id'>[] = [
    {
      name: 'Premium Ceramic Brake Pads',
      description: 'Ultra-quiet performance with superior stopping power.',
      price: 45.99,
      category: 'Brakes',
      brand: 'DuraStop',
      imageUrl: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&q=80&w=400',
      stock: 50,
      compatibility: ['Toyota Camry', 'Honda Accord'],
      rating: 4.8,
      reviewsCount: 124
    },
    {
      name: 'High-Flow Air Filter',
      description: 'Increase horsepower and acceleration with improved airflow.',
      price: 24.50,
      category: 'Engine',
      brand: 'AirForce',
      imageUrl: 'https://images.unsplash.com/photo-1621905252507-b354bcadcabc?auto=format&fit=crop&q=80&w=400',
      stock: 30,
      compatibility: ['Ford F-150', 'Chevrolet Silverado'],
      rating: 4.5,
      reviewsCount: 89
    },
    {
      name: 'Platinum Spark Plug',
      description: 'Long-lasting ignition performance for modern engines.',
      price: 8.99,
      category: 'Ignition',
      brand: 'SparkMaster',
      imageUrl: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&q=80&w=400',
      stock: 200,
      compatibility: ['All Models'],
      rating: 4.9,
      reviewsCount: 450
    },
    {
      name: 'Synthetic Oil Filter',
      description: 'Maximum protection for extended oil change intervals.',
      price: 12.99,
      category: 'Maintenance',
      brand: 'PureFlow',
      imageUrl: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&q=80&w=400',
      stock: 100,
      compatibility: ['Various'],
      rating: 4.7,
      reviewsCount: 210
    }
  ];

  for (const product of initialProducts) {
    try {
      await addDoc(collection(db, PRODUCTS_COLLECTION), product);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, PRODUCTS_COLLECTION);
    }
  }
};
