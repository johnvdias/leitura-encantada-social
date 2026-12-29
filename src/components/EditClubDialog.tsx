import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Settings, Loader2, Upload } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { ImageCropperDialog } from "./ImageCropperDialog";

interface Book {
  id: string;
  title: string;
}

interface EditClubDialogProps {
  club: {
    id: string;
    name: string;
    description: string;
    is_private: boolean;
    max_members: number;
    current_book_id?: string | null;
    avatar_url?: string | null;
  };
  onUpdate: () => void;
}

export function EditClubDialog({ club, onUpdate }: EditClubDialogProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(club.name);
  const [description, setDescription] = useState(club.description || "");
  const [isPrivate, setIsPrivate] = useState(club.is_private);
  const [maxMembers, setMaxMembers] = useState(club.max_members);
  const [currentBookId, setCurrentBookId] = useState<string | null>(club.current_book_id || null);
  const [userBooks, setUserBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(club.avatar_url || null);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToCrop(reader.result as string);
        setCropperOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const onCropComplete = (croppedImageBlob: Blob) => {
    const croppedFile = new File([croppedImageBlob], `avatar-${club.id}.jpeg`, { type: "image/jpeg" });
    setAvatarFile(croppedFile);
    setAvatarPreview(URL.createObjectURL(croppedFile));
    setCropperOpen(false);
  };

  const uploadAvatar = async (): Promise<string | null> => {
    if (!avatarFile) return club.avatar_url ?? null;

    const filePath = `${club.id}/avatar.jpeg`;
    const { error: uploadError } = await supabase.storage
      .from('club-avatars')
      .upload(filePath, avatarFile, { upsert: true, contentType: avatarFile.type });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('club-avatars').getPublicUrl(filePath);
    return `${data.publicUrl}?t=${Date.now()}`;
  };

  useEffect(() => {
    const fetchUserBooks = async () => {
      if (!user || !open) return;
      const { data, error } = await supabase
        .from('books')
        .select('id, title')
        .eq('user_id', user.id)
        .order('title');
      if (error) {
        console.error('Error fetching books:', error);
      } else {
        setUserBooks(data);
      }
    };
    fetchUserBooks();
  }, [user, open]);

  // Esse diálogo fica montado o tempo todo dentro da página do clube, não só
  // quando aberto - o useState acima só captura os dados do clube na
  // primeira renderização. Se o clube mudar por fora nesse meio tempo (ex:
  // o sorteio de próximo livro atualizando current_book_id), reabrir
  // "Editar Clube" mostrava dados desatualizados, e salvar sem mexer nesse
  // campo revertia a mudança silenciosamente. Recarrega os campos toda vez
  // que o diálogo abre.
  useEffect(() => {
    if (!open) return;
    setName(club.name);
    setDescription(club.description || "");
    setIsPrivate(club.is_private);
    setMaxMembers(club.max_members);
    setCurrentBookId(club.current_book_id || null);
    setAvatarPreview(club.avatar_url || null);
    setAvatarFile(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    try {
      const avatar_url = await uploadAvatar();

      const { error } = await supabase
        .from('clubs')
        .update({
          name: name.trim(),
          description: description.trim() || null,
          is_private: isPrivate,
          max_members: maxMembers || 1,
          current_book_id: currentBookId,
          avatar_url,
        })
        .eq('id', club.id);

      if (error) throw error;

      toast({
        title: "Clube atualizado",
        description: "As informações do clube foram atualizadas com sucesso",
      });

      setOpen(false);
      onUpdate();
    } catch (error) {
      console.error('Error updating club:', error);
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o clube",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Settings className="h-4 w-4 mr-1" />
          Editar Clube
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Editar Clube</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={avatarPreview || undefined} />
              <AvatarFallback>{name.charAt(0).toUpperCase() || '?'}</AvatarFallback>
            </Avatar>
            <Input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
              id="club-avatar-upload"
            />
            <Button type="button" variant="outline" asChild>
              <Label htmlFor="club-avatar-upload" className="cursor-pointer flex items-center">
                <Upload className="h-4 w-4 mr-2" /> Alterar Foto
              </Label>
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Nome do Clube</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do clube" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descreva o clube de leitura..." rows={3} />
          </div>

          <div className="space-y-2">
            <Label>Leitura Atual do Clube</Label>
            <Select
              onValueChange={(value) => setCurrentBookId(value === "none" ? null : value)}
              value={currentBookId || "none"}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione um livro" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum livro</SelectItem>
                {userBooks.map((book) => (
                  <SelectItem key={book.id} value={book.id}>
                    {book.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="maxMembers">Máximo de Membros</Label>
            <Input
              id="maxMembers"
              type="number"
              min={1}
              max={1000}
              value={maxMembers === 0 ? "" : maxMembers}
              onChange={(e) => setMaxMembers(e.target.value === "" ? 0 : Number(e.target.value))}
              required
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="private">Clube Privado</Label>
            <Switch id="private" checked={isPrivate} onCheckedChange={setIsPrivate} />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar Alterações
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

    <ImageCropperDialog
      open={cropperOpen}
      onOpenChange={setCropperOpen}
      imageSrc={imageToCrop}
      onCropComplete={onCropComplete}
    />
    </>
  );
}
