import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { MapPin, Phone, Mail, Clock, Send, Facebook, Youtube, Instagram, MessageCircle, Link as LinkIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { useSchoolSettings } from '@/hooks/useSchoolSettings';
import { MapEmbed } from '@/components/MapEmbed';
import { contactService } from '@/services/contact.service';

const contactSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกชื่อ-นามสกุล'),
  phone: z.string().trim().optional().default(''),
  email: z.string().trim().email('รูปแบบอีเมลไม่ถูกต้อง'),
  subject: z.string().trim().min(1, 'กรุณากรอกหัวข้อที่ต้องการติดต่อ'),
  message: z.string().trim().min(1, 'กรุณากรอกรายละเอียดข้อความ'),
});

type ContactFormValues = z.infer<typeof contactSchema>;



const ContactSection = () => {
  const { toast } = useToast();
  const { settings } = useSchoolSettings();

  const contactInfo = [
    {
      icon: MapPin,
      title: 'ที่อยู่',
      content: settings.contact_address,
    },
    {
      icon: Phone,
      title: 'โทรศัพท์',
      content: settings.contact_phone,
    },
    {
      icon: Mail,
      title: 'อีเมล',
      content: settings.contact_email,
    },
    {
      icon: Clock,
      title: 'เวลาทำการ',
      content: 'จันทร์ - ศุกร์ 07:30 - 16:30 น.',
    },
  ];

  const platformIcons: Record<string, React.ElementType> = {
    facebook: Facebook,
    youtube: Youtube,
    instagram: Instagram,
    line: MessageCircle,
  };

  const socialLinks = (settings.social_links || []).map(link => ({
    icon: platformIcons[link.platform] || LinkIcon,
    href: link.url,
    label: link.platform,
    show: !!link.url,
  }));
  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', phone: '', email: '', subject: '', message: '' },
  });

  const submitMutation = useMutation({
    mutationFn: (values: ContactFormValues) =>
      contactService.submit({
        name: values.name,
        email: values.email,
        phone: values.phone ?? '',
        subject: values.subject,
        message: values.message,
      }),
    onSuccess: () => {
      toast({
        title: 'ส่งข้อความสำเร็จ',
        description: 'เราได้รับข้อความของคุณแล้ว จะติดต่อกลับโดยเร็วที่สุด',
      });
      form.reset();
    },
    onError: () => {
      toast({
        variant: 'destructive',
        title: 'เกิดข้อผิดพลาด',
        description: 'ไม่สามารถส่งข้อความได้ กรุณาลองใหม่อีกครั้ง',
      });
    },
  });

  const onSubmit = (values: ContactFormValues) => {
    submitMutation.mutate(values);
  };

  return (
    <section id="contact" className="section-padding bg-background">
      <div className="container-school">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="inline-block text-accent font-semibold mb-4">ติดต่อเรา</span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-6">
            พร้อมให้<span className="text-primary">บริการ</span>
          </h2>
          <p className="text-muted-foreground text-lg">
            มีคำถามหรือต้องการข้อมูลเพิ่มเติม? ติดต่อเราได้ทุกช่องทาง
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Contact Info */}
          <div>
            <div className="bg-primary rounded-3xl p-8 md:p-10 mb-8">
              <h3 className="text-2xl font-bold text-primary-foreground mb-8">ข้อมูลติดต่อ</h3>
              <div className="space-y-6">
                {contactInfo.map((item, index) => (
                  <div key={index} className="flex gap-4">
                    <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
                      <item.icon className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-primary-foreground mb-1">{item.title}</h4>
                      <p className="text-primary-foreground/80">{item.content}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Social Links */}
              <div className="mt-10 pt-8 border-t border-primary-foreground/20">
                <h4 className="font-semibold text-primary-foreground mb-4">ติดตามเรา</h4>
                <div className="flex gap-3 flex-wrap">
                  {settings.social_links && settings.social_links.length > 0 ? (
                    settings.social_links.map((link, index) => {
                      const getSocialIcon = (platform: string) => {
                        switch (platform) {
                          case 'facebook': return Facebook;
                          case 'youtube': return Youtube;
                          case 'instagram': return Instagram;
                          case 'line': return MessageCircle; // Unfortunately Lucide doesn't have Line icon, using MessageCircle
                          default: return LinkIcon;
                        }
                      };
                      const Icon = getSocialIcon(link.platform);

                      // Assign colors based on platform
                      const getColor = (platform: string) => {
                        switch (platform) {
                          case 'facebook': return 'hover:bg-blue-600';
                          case 'youtube': return 'hover:bg-red-600';
                          case 'instagram': return 'hover:bg-rose-600';
                          case 'line': return 'hover:bg-green-500';
                          default: return 'hover:bg-accent';
                        }
                      }

                      return (
                        <a
                          key={index}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={link.platform}
                          className={`w-11 h-11 rounded-xl bg-primary-foreground/10 flex items-center justify-center text-primary-foreground ${getColor(link.platform)} hover:text-primary-foreground transition-colors`}
                        >
                          <Icon className="w-5 h-5" />
                        </a>
                      );
                    })
                  ) : (
                    <p className="text-sm text-primary-foreground/80">ติดตามข้อมูลข่าวสารได้เร็วๆ นี้</p>
                  )}
                </div>
              </div>
            </div>

            {/* Map */}
            <div className="bg-card rounded-2xl overflow-hidden shadow-lg border border-border h-64">
              <MapEmbed url={settings.google_maps_embed} title={`แผนที่${settings.school_name}`} />
            </div>
          </div>

          {/* Contact Form */}
          <div className="bg-card rounded-3xl p-8 md:p-10 shadow-lg border border-border">
            <h3 className="text-2xl font-bold text-foreground mb-8">ส่งข้อความถึงเรา</h3>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>ชื่อ-นามสกุล *</FormLabel>
                        <FormControl>
                          <Input placeholder="กรอกชื่อ-นามสกุล" className="h-12" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>เบอร์โทรศัพท์</FormLabel>
                        <FormControl>
                          <Input type="tel" placeholder="0XX-XXX-XXXX" className="h-12" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>อีเมล *</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="example@email.com" className="h-12" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>เรื่อง *</FormLabel>
                      <FormControl>
                        <Input placeholder="หัวข้อที่ต้องการติดต่อ" className="h-12" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ข้อความ *</FormLabel>
                      <FormControl>
                        <Textarea placeholder="รายละเอียดที่ต้องการสอบถาม..." rows={5} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  size="lg"
                  className="w-full bg-accent text-accent-foreground font-semibold hover:bg-accent/90 h-14 gap-2"
                  disabled={submitMutation.isPending}
                >
                  <Send className="w-5 h-5" />
                  {submitMutation.isPending ? 'กำลังส่ง...' : 'ส่งข้อความ'}
                </Button>
              </form>
            </Form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
