"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Package,
  Zap,
  AlertCircle,
  Loader2,
  X,
} from "lucide-react";
import ConfirmModal from "@/components/ui/confirm-modal";
import {
  createRewardAction,
  updateRewardAction,
  deleteRewardAction,
} from "./actions";

type Reward = {
  id: string;
  item_name: string;
  point_cost: number;
  stock_quantity: number;
  supplier: string | null;
  image_url: string | null;
  is_active: boolean;
};

type Props = {
  initialRewards: Reward[];
};

const LOW_STOCK_THRESHOLD = 10;
const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2MB
const DEFAULT_REWARD_IMAGE = "/BankSampahLogoJosJis.png";

export default function RewardsClient({ initialRewards }: Props) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

  const markImageFailed = (id: string) => {
    setFailedImages((prev) => new Set(prev).add(id));
  };

  // State modal tambah/edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Reward | null>(null);
  const [itemName, setItemName] = useState("");
  const [pointCost, setPointCost] = useState("");
  const [stock, setStock] = useState("");
  const [supplier, setSupplier] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [modalError, setModalError] = useState("");

  // Upload gambar (file + preview)
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState(""); // URL lama / objectURL
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const applyFile = (file: File) => {
    setModalError("");
    if (!file.type.startsWith("image/")) {
      setModalError("File harus berupa gambar.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setModalError("Ukuran gambar maksimal 2MB.");
      return;
    }
    setImageFile(file);
    setImagePreview((prev) => {
      if (prev.startsWith("blob:")) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview((prev) => {
      if (prev.startsWith("blob:")) URL.revokeObjectURL(prev);
      return "";
    });
  };

  // State modal hapus
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<Reward | null>(null);

  const filteredRewards = initialRewards.filter((r) =>
    r.item_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openCreate = () => {
    setEditing(null);
    setItemName("");
    setPointCost("");
    setStock("");
    setSupplier("");
    clearImage();
    setIsActive(true);
    setModalError("");
    setIsModalOpen(true);
  };

  const openEdit = (reward: Reward) => {
    setEditing(reward);
    setItemName(reward.item_name);
    setPointCost(String(Number(reward.point_cost)));
    setStock(String(Number(reward.stock_quantity)));
    setSupplier(reward.supplier ?? "");
    setImageFile(null);
    setImagePreview(reward.image_url ?? "");
    setIsActive(reward.is_active);
    setModalError("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isPending) return;
    setIsModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");

    const formData = new FormData();
    formData.set("item_name", itemName);
    formData.set("point_cost", String(Number(pointCost)));
    formData.set("stock_quantity", String(Number(stock)));
    formData.set("supplier", supplier);
    formData.set("is_active", String(isActive));
    if (imageFile) formData.set("image", imageFile);

    startTransition(async () => {
      try {
        if (editing) {
          await updateRewardAction(editing.id, formData);
        } else {
          await createRewardAction(formData);
        }
        setIsModalOpen(false);
        router.refresh();
      } catch (err) {
        setModalError(
          err instanceof Error ? err.message : "Gagal menyimpan hadiah."
        );
      }
    });
  };

  const openDeleteConfirm = (reward: Reward) => {
    setItemToDelete(reward);
    setIsDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    if (isPending) return;
    setIsDeleteModalOpen(false);
    setItemToDelete(null);
  };

  const handleConfirmDelete = () => {
    if (!itemToDelete) return;
    setError("");

    startTransition(async () => {
      try {
        await deleteRewardAction(itemToDelete.id);
        setIsDeleteModalOpen(false);
        setItemToDelete(null);
        router.refresh();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal menghapus hadiah."
        );
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 text-left">Katalog &amp; Stok Hadiah</h2>
          <p className="text-sm text-gray-500 text-left">
            Kelola stok barang dan harga poin penukaran. Menampilkan {filteredRewards.length} dari{" "}
            {initialRewards.length} hadiah.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700"
        >
          <Plus className="-ml-1 mr-2 h-5 w-5" />
          Tambah Barang
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white shadow rounded-lg border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center relative">
          <span className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none">
            <Search size={18} className="text-gray-400" />
          </span>
          <input
            type="text"
            placeholder="Cari nama barang..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Barang</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Harga (Poin)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sisa Stok</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRewards.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-gray-400">
                    Belum ada hadiah. Klik &quot;Tambah Barang&quot; untuk mulai.
                  </td>
                </tr>
              )}
              {filteredRewards.map((item) => {
                const lowStock = item.stock_quantity <= LOW_STOCK_THRESHOLD;
                const imgSrc =
                  item.image_url && !failedImages.has(item.id)
                    ? item.image_url
                    : DEFAULT_REWARD_IMAGE;
                const isDefaultImage = imgSrc === DEFAULT_REWARD_IMAGE;
                return (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-12 w-12 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 overflow-hidden border border-gray-200">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imgSrc}
                            alt={item.item_name}
                            onError={() => markImageFailed(item.id)}
                            className={`h-full w-full ${isDefaultImage ? "object-contain p-1" : "object-cover"}`}
                          />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-bold text-gray-900">{item.item_name}</div>
                          <div className="text-xs text-gray-500">ID: {item.id.slice(0, 8)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm font-bold text-green-700">
                        <Zap size={14} className="mr-1" />
                        {Number(item.point_cost).toLocaleString()} Poin
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col">
                        <div className={`flex items-center text-sm font-medium ${lowStock ? "text-red-600" : "text-gray-900"}`}>
                          <Package size={14} className="mr-2 text-gray-400" />
                          {item.stock_quantity} unit
                        </div>
                        {lowStock && (
                          <span className="flex items-center text-[10px] font-bold text-red-600 mt-1 uppercase">
                            <AlertCircle size={10} className="mr-1" /> Stok Menipis
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {item.supplier ?? "-"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${item.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>
                        {item.is_active ? "Aktif" : "Non-aktif"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-2">
                        <button
                          onClick={() => openEdit(item)}
                          className="text-blue-600 hover:text-blue-900"
                          title="Edit"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={() => openDeleteConfirm(item)}
                          disabled={isPending}
                          className="text-red-600 hover:text-red-900 disabled:opacity-50"
                          title="Hapus"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black bg-opacity-50" onClick={closeModal}></div>
          <div className="relative bg-white rounded-xl shadow-lg w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">
                {editing ? "Edit Hadiah" : "Tambah Hadiah Baru"}
              </h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            {modalError && (
              <div className="bg-red-50 border-l-4 border-red-400 p-3 text-sm text-red-700 mb-4">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 text-left">Nama Barang</label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="Contoh: Minyak Goreng 1L"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 text-left">Harga Poin</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={pointCost}
                    onChange={(e) => setPointCost(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 text-left">Stok</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 text-left">Supplier (opsional)</label>
                <input
                  type="text"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  placeholder="Contoh: Toko Makmur"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 text-left">Gambar Barang (opsional)</label>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) applyFile(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative border-2 border-dashed rounded-md p-4 text-center cursor-pointer transition-colors ${
                    isDragging ? "border-green-500 bg-green-50" : "border-gray-300 hover:border-green-400"
                  }`}
                >
                  {imagePreview ? (
                    <div className="flex flex-col items-center space-y-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="h-24 w-24 object-cover rounded-md border border-gray-200"
                      />
                      <span className="text-xs text-gray-500">Klik atau tarik gambar lain untuk mengganti</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearImage();
                        }}
                        className="text-xs font-medium text-red-600 hover:text-red-800"
                      >
                        Hapus gambar
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">
                      Tarik &amp; lepas gambar di sini, atau klik untuk pilih file (maks 2MB)
                    </p>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) applyFile(file);
                      e.target.value = "";
                    }}
                  />
                </div>
              </div>

              <label className="flex items-center space-x-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                <span>Aktif</span>
              </label>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isPending}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="animate-spin mr-2 h-4 w-4" />}
                  Simpan Hadiah
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Konfirmasi Hapus"
        message={
          <>
            Apakah Anda yakin ingin menghapus hadiah{" "}
            <strong>{itemToDelete?.item_name}</strong>? Tindakan ini tidak dapat
            dibatalkan.
          </>
        }
        confirmLabel="Hapus Hadiah"
        variant="danger"
        isPending={isPending}
        onConfirm={handleConfirmDelete}
        onCancel={closeDeleteModal}
      />
    </div>
  );
}
