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

import { t } from '@/i18n';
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
      toast.error(t('Veuillez remplir tous les champs'));
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'contact'), {
        ...formData,
        timestamp: Timestamp.now(),
        status: 'nouveau'
      });

      toast.success(t('Message envoyé avec succès !'));
      setFormData({
        name: '',
        email: '',
        subject: '',
        message: ''
      });
    } catch (error) {
      console.error(error);
      toast.error(t('Erreur lors de l\'envoi du message'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageWrapper>
      <div className="page-container py-12 animate-fade-in">
        <div className="max-w-6xl mx-auto">

          {/* Header */}
          <header className="mb-12 border-b border-border pb-8">
            <div className="mb-3 flex items-center gap-3">
              <span className="rule-accent" aria-hidden />
              <span className="eyebrow">{t('Nous écrire')}</span>
            </div>
            <h1>{t('Contact')}</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              {t('Une question, une suggestion, un signalement : nous répondons sous quelques jours.')}
            </p>
          </header>

          <div className="grid md:grid-cols-3 gap-8">

            {/* Cartes infos */}
            <div className="space-y-6">

              <Card className="border-border border-1 transition-all">
                <CardContent className="pt-6">
                  <div className="flex gap-4">
                    <div className="h-12 w-12 rounded-full bg-accent flex items-center justify-center">
                      <Mail className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{t('Email')}</h3>
                      <p className="text-sm text-muted-foreground">{t('synerzam@gmail.com')}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border border-1 transition-all">
                <CardContent className="pt-6">
                  <div className="flex gap-4">
                    <div className="h-12 w-12 rounded-full bg-accent flex items-center justify-center">
                      <Phone className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{t('Téléphone')}</h3>
                      <p className="text-sm text-muted-foreground">+216 52098223</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border border-1 transition-all">
                <CardContent className="pt-6">
                  <div className="flex gap-4">
                    <div className="h-12 w-12 rounded-full bg-accent flex items-center justify-center">
                      <MapPin className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{t('Adresse')}</h3>
                      <p className="text-sm text-muted-foreground">
                        {t('Monatir, Tunisie')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

            </div>

            {/* Formulaire */}
            <Card className="md:col-span-2 border-border shadow-lg">
              <CardHeader>
                <CardTitle className="text-2xl">{t('Envoyez-nous un message')}</CardTitle>
              </CardHeader>

              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">

                  <div className="grid md:grid-cols-2 gap-4">

                    <div className="space-y-2">
                      <Label>{t('Nom complet *')}</Label>
                      <Input
                        placeholder={t('Votre nom')}
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="border-border hover:border-primary focus:border-primary focus:ring-ring transition-colors"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>{t('Email *')}</Label>
                      <Input
                        type="email"
                        placeholder={t('votre@email.com')}
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="border-border hover:border-primary focus:border-primary focus:ring-ring transition-colors"
                        required
                      />
                    </div>

                  </div>

                  <div className="space-y-2">
                    <Label>{t('Sujet *')}</Label>
                    <Input
                      placeholder={t('Objet de votre message')}
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      className="border-border hover:border-primary focus:border-primary focus:ring-ring transition-colors"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>{t('Message *')}</Label>
                    <Textarea
                      rows={6}
                      placeholder={t('Décrivez votre demande...')}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="border-border hover:border-primary focus:border-primary focus:ring-ring transition-colors"
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="
                      w-full
                      bg-primary
                      text-primary-foreground
                      border-2 border-transparent
                      hover:border-primary
                      hover:bg-primary/90
                      transition-all
                   "
                  >
                    {loading ? (
                      t('Envoi en cours...')
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        {t('Envoyer le message')}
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
