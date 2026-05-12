import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import type { FoodItem } from "./data";

export type ItemStatus = "kutilmoqda" | "tayor" | "bekor";
export type TableStatus = "band" | "ovqatlanmoqda" | "tayor" | "bosh";

export interface OrderItem {
  id: string;
  foodId: number;
  name: string;
  price: number;
  status: ItemStatus;
}

export interface TableOrder {
  id: string;
  tableId: string;
  tableLabel: string;
  zone: string;
  userId: string;
  userEmail: string;
  date: string;
  reservationDate: string;
  reservationTime: string;
  guests: number;
  items: OrderItem[];
  tableStatus: TableStatus;
  total: number;
}

interface TableOrdersContextType {
  tableOrders: TableOrder[];
  getTableOrder: (tableId: string) => TableOrder | undefined;
  createTableOrder: (params: {
    tableId: string; tableLabel: string; zone: string;
    userId: string; userEmail: string;
    reservationDate: string; reservationTime: string; guests: number;
  }) => TableOrder;
  addItemsToOrder: (orderId: string, foods: FoodItem[]) => void;
  addSingleItem: (orderId: string, food: FoodItem) => void;
  removeItem: (orderId: string, itemId: string) => void;
  updateItemStatus: (orderId: string, itemId: string, status: ItemStatus) => void;
  updateTableStatus: (orderId: string, status: TableStatus) => void;
  clearTable: (tableId: string) => void;
}

const KEY = "kk_table_orders";
const TableOrdersContext = createContext<TableOrdersContextType | null>(null);

function load(): TableOrder[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}

function save(orders: TableOrder[]) {
  localStorage.setItem(KEY, JSON.stringify(orders));
}

export function TableOrdersProvider({ children }: { children: ReactNode }) {
  const [tableOrders, setTableOrders] = useState<TableOrder[]>(load);

  const update = useCallback((orders: TableOrder[]) => {
    setTableOrders(orders);
    save(orders);
  }, []);

  const getTableOrder = useCallback((tableId: string) =>
    tableOrders.find(o => o.tableId === tableId && o.tableStatus !== "bosh"),
  [tableOrders]);

  const createTableOrder = useCallback((params: {
    tableId: string; tableLabel: string; zone: string;
    userId: string; userEmail: string;
    reservationDate: string; reservationTime: string; guests: number;
  }): TableOrder => {
    const order: TableOrder = {
      id: Math.random().toString(36).slice(2).toUpperCase(),
      ...params,
      date: new Date().toLocaleString("sv"),
      items: [],
      tableStatus: "band",
      total: 0,
    };
    update([...tableOrders.filter(o => o.tableId !== params.tableId || o.tableStatus === "bosh"), order]);
    return order;
  }, [tableOrders, update]);

  const addItemsToOrder = useCallback((orderId: string, foods: FoodItem[]) => {
    const orders = tableOrders.map(o => {
      if (o.id !== orderId) return o;
      const newItems: OrderItem[] = foods.map(f => ({
        id: Math.random().toString(36).slice(2),
        foodId: f.id, name: f.name, price: f.price, status: "kutilmoqda",
      }));
      const items = [...o.items, ...newItems];
      return { ...o, items, total: items.reduce((s, i) => s + i.price, 0), tableStatus: "ovqatlanmoqda" as TableStatus };
    });
    update(orders);
  }, [tableOrders, update]);

  const addSingleItem = useCallback((orderId: string, food: FoodItem) => {
    const orders = tableOrders.map(o => {
      if (o.id !== orderId) return o;
      const newItem: OrderItem = {
        id: Math.random().toString(36).slice(2),
        foodId: food.id, name: food.name, price: food.price, status: "kutilmoqda",
      };
      const items = [...o.items, newItem];
      return { ...o, items, total: items.reduce((s, i) => s + i.price, 0), tableStatus: "ovqatlanmoqda" as TableStatus };
    });
    update(orders);
  }, [tableOrders, update]);

  const removeItem = useCallback((orderId: string, itemId: string) => {
    const orders = tableOrders.map(o => {
      if (o.id !== orderId) return o;
      const items = o.items.filter(i => i.id !== itemId);
      return { ...o, items, total: items.reduce((s, i) => s + i.price, 0) };
    });
    update(orders);
  }, [tableOrders, update]);

  const updateItemStatus = useCallback((orderId: string, itemId: string, status: ItemStatus) => {
    const orders = tableOrders.map(o => {
      if (o.id !== orderId) return o;
      const items = o.items.map(i => i.id === itemId ? { ...i, status } : i);
      return { ...o, items };
    });
    update(orders);
  }, [tableOrders, update]);

  const updateTableStatus = useCallback((orderId: string, status: TableStatus) => {
    update(tableOrders.map(o => o.id === orderId ? { ...o, tableStatus: status } : o));
  }, [tableOrders, update]);

  const clearTable = useCallback((tableId: string) => {
    update(tableOrders.map(o => o.tableId === tableId ? { ...o, tableStatus: "bosh" } : o));
  }, [tableOrders, update]);

  return (
    <TableOrdersContext.Provider value={{
      tableOrders, getTableOrder, createTableOrder,
      addItemsToOrder, addSingleItem, removeItem,
      updateItemStatus, updateTableStatus, clearTable,
    }}>
      {children}
    </TableOrdersContext.Provider>
  );
}

export function useTableOrders() {
  const ctx = useContext(TableOrdersContext);
  if (!ctx) throw new Error("useTableOrders must be used within TableOrdersProvider");
  return ctx;
}
