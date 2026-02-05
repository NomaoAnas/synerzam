import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import { toast } from 'sonner';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/services/firebase';

const Contact = () => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      toast.error('Veuillez remplir tous les champs');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'contact'), {
        ...formData,
        timestamp: Timestamp.now(),
        status: 'nouveau'
      });

      toast.success('Message envoyé avec succès !');
      setFormData({
        name: '',
        email: '',
        subject: '',
        message: ''
      });
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l'envoi du message");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageWrapper>
      <div className="page-container py-12 animate-fade-in">
        <div className="max-w-6xl mx-auto">

          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
              Contactez-nous
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Une question, une suggestion ou besoin d'aide ?  
              Notre équipe vous répondra rapidement.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">

            {/* Cartes infos */}
            <div className="space-y-6">

              <Card className="border-violet-200 border-1 transition-all">
                <CardContent className="pt-6">
                  <div className="flex gap-4">
                    <div className="h-12 w-12 rounded-full bg-violet-100 flex items-center justify-center">
                      <Mail className="h-6 w-6 text-violet-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Email</h3>
                      <p className="text-sm text-muted-foreground">sahelsoftedge@gmail.com</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-violet-200 border-1 transition-all">
                <CardContent className="pt-6">
                  <div className="flex gap-4">
                    <div className="h-12 w-12 rounded-full bg-violet-100 flex items-center justify-center">
                      <Phone className="h-6 w-6 text-violet-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Téléphone</h3>
                      <p className="text-sm text-muted-foreground">+216 52098223</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-violet-200  border-1 transition-all">
                <CardContent className="pt-6">
                  <div className="flex gap-4">
                    <div className="h-12 w-12 rounded-full bg-violet-100 flex items-center justify-center">
                      <MapPin className="h-6 w-6 text-violet-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Adresse</h3>
                      <p className="text-sm text-muted-foreground">
                        Monatir, Tunisie
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

            </div>

            {/* Formulaire */}
            <Card className="md:col-span-2 border-violet-200 shadow-lg">
              <CardHeader>
                <CardTitle className="text-2xl">Envoyez-nous un message</CardTitle>
              </CardHeader>

              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">

                  <div className="grid md:grid-cols-2 gap-4">

                    <div className="space-y-2">
                      <Label>Nom complet *</Label>
                      <Input
                        placeholder="Votre nom"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="border-violet-200 hover:border-violet-400 focus:border-violet-500 focus:ring-violet-500 transition-colors"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Email *</Label>
                      <Input
                        type="email"
                        placeholder="votre@email.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="border-violet-200 hover:border-violet-400 focus:border-violet-500 focus:ring-violet-500 transition-colors"
                        required
                      />
                    </div>

                  </div>

                  <div className="space-y-2">
                    <Label>Sujet *</Label>
                    <Input
                      placeholder="Objet de votre message"
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      className="border-violet-200 hover:border-violet-400 focus:border-violet-500 focus:ring-violet-500 transition-colors"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Message *</Label>
                    <Textarea
                      rows={6}
                      placeholder="Décrivez votre demande..."
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="border-violet-200 hover:border-violet-400 focus:border-violet-500 focus:ring-violet-500 transition-colors"
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="
                      w-full
                      bg-gradient-to-r from-violet-600 to-purple-600
                      text-white
                      border-2 border-transparent
                      hover:border-violet-400
                      hover:from-violet-700 hover:to-purple-700
                      transition-all
                    "
                  >
                    {loading ? (
                      "Envoi en cours..."
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Envoyer le message
                      </>
                    )}
                  </Button>

                </form>
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </PageWrapper>
  );
};

export default Contact;
