import { useState } from "react";
import { z } from "zod";
import { CalendarDays, Loader2, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  customer_name: z.string().trim().min(1, "Your name is required").max(120),
  customer_email: z.string().trim().email("Enter a valid email").max(255).or(z.literal("")),
  customer_phone: z.string().trim().min(7, "Your phone number is required").max(30),
  service: z.string().trim().min(1, "Choose a service").max(120),
  premises_type: z.string().trim().min(1, "Choose the premises type").max(80),
  location: z.string().trim().min(2, "Enter the premises location").max(255),
  preferred_date: z.string().optional(),
  notes: z.string().trim().max(2000),
});

const services = [
  "CCTV installation",
  "Access control",
  "Alarm systems",
  "Electric fencing",
  "Network cabling",
  "Cyber security assessment",
  "Other security or technology service",
];

const premisesTypes = ["Home", "Office", "Retail shop", "Warehouse", "School", "Other"];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SiteSurveyDialog = ({ open, onOpenChange }: Props) => {
  const { toast } = useToast();
  const [form, setForm] = useState({
    customer_name: "",
    customer_email: "",
    customer_phone: "",
    service: "",
    premises_type: "",
    location: "",
    preferred_date: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const submit = async () => {
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach(issue => {
        if (issue.path[0]) nextErrors[String(issue.path[0])] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSending(true);
    try {
      const { error } = await supabase.from("site_survey_requests").insert({
        ...parsed.data,
        customer_email: parsed.data.customer_email || "",
        preferred_date: parsed.data.preferred_date || null,
      });
      if (error) throw error;

      void supabase.functions.invoke("notify-admin", {
        body: {
          type: "quote",
          name: parsed.data.customer_name,
          phone: parsed.data.customer_phone,
          subject: `Site survey: ${parsed.data.service}`,
        },
      }).catch(() => undefined);

      toast({ title: "Survey request sent", description: "Our team will contact you to confirm a suitable time." });
      setForm({ customer_name: "", customer_email: "", customer_phone: "", service: "", premises_type: "", location: "", preferred_date: "", notes: "" });
      onOpenChange(false);
    } catch (error) {
      toast({ title: "Could not send request", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const setField = (field: keyof typeof form, value: string) => setForm(current => ({ ...current, [field]: value }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Book a site survey</DialogTitle>
          <DialogDescription>Tell us about the premises and the service you need.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="survey-name">Name</Label>
            <Input id="survey-name" value={form.customer_name} onChange={event => setField("customer_name", event.target.value)} />
            {errors.customer_name && <p className="text-xs text-destructive">{errors.customer_name}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="survey-phone">Phone</Label>
            <Input id="survey-phone" value={form.customer_phone} onChange={event => setField("customer_phone", event.target.value)} placeholder="0712 345 678" />
            {errors.customer_phone && <p className="text-xs text-destructive">{errors.customer_phone}</p>}
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="survey-email">Email (optional)</Label>
            <Input id="survey-email" type="email" value={form.customer_email} onChange={event => setField("customer_email", event.target.value)} />
            {errors.customer_email && <p className="text-xs text-destructive">{errors.customer_email}</p>}
          </div>
          <div className="space-y-2">
            <Label>Service</Label>
            <Select value={form.service} onValueChange={value => setField("service", value)}>
              <SelectTrigger><SelectValue placeholder="Choose a service" /></SelectTrigger>
              <SelectContent>{services.map(service => <SelectItem key={service} value={service}>{service}</SelectItem>)}</SelectContent>
            </Select>
            {errors.service && <p className="text-xs text-destructive">{errors.service}</p>}
          </div>
          <div className="space-y-2">
            <Label>Premises type</Label>
            <Select value={form.premises_type} onValueChange={value => setField("premises_type", value)}>
              <SelectTrigger><SelectValue placeholder="Choose premises" /></SelectTrigger>
              <SelectContent>{premisesTypes.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent>
            </Select>
            {errors.premises_type && <p className="text-xs text-destructive">{errors.premises_type}</p>}
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="survey-location">Location</Label>
            <Input id="survey-location" value={form.location} onChange={event => setField("location", event.target.value)} placeholder="Area, town, or estate" />
            {errors.location && <p className="text-xs text-destructive">{errors.location}</p>}
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="survey-date">Preferred date (optional)</Label>
            <div className="relative">
              <CalendarDays className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="survey-date" type="date" min={new Date().toISOString().slice(0, 10)} value={form.preferred_date} onChange={event => setField("preferred_date", event.target.value)} className="pl-9" />
            </div>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="survey-notes">Additional details (optional)</Label>
            <Textarea id="survey-notes" rows={3} value={form.notes} onChange={event => setField("notes", event.target.value)} maxLength={2000} />
          </div>
          <Button type="button" className="sm:col-span-2" disabled={sending} onClick={submit}>
            {sending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending…</> : <><Send className="mr-2 h-4 w-4" /> Send survey request</>}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SiteSurveyDialog;